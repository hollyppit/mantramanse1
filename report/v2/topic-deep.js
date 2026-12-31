/* 주제 심화 2차(2026-11-06) — 재물·커리어·인연·개운(공간) 장에 만세력 계산을 순위·그래프 블록으로 붙인다.
   · 계산은 하지 않는다. 이미 있는 엔진만 읽는다:
       engine.js evaluateDomainLuck(+확장 지표 12종) · wealth-career.js(수익 유형·업무 환경·직업·약점) · compat-pair.js(두 사람 궁합)
       fengshui-engine.js(현공비성·팔택) · fengshui-data.js(업종 오행) · region-reading.js(방위오행 해석) · wish-spots.js(소원성취 명당)
   · 등급(좋음·무난·조심, 2026-11-20 3단계)은 /luck-grade.js 공용 기준을 그대로 쓴다(만세력 ‘운세 흐름 → 그래프 지표’와 같은 모듈).
   · 스위치 topicDeep(기본 꺼짐): 관리자 운세 환경 탭 또는 로컬·미리보기 주소 ?mantraFlags=topicDeep. 꺼져 있으면 아무것도 붙이지 않는다.
   · 사건을 예측하지 않는다. 점수는 이 앱 해석 모델의 상대 비교이며, 문장은 엔진이 만든 요약·근거를 그대로 옮긴다.
   연결: reading-feature.js 가 SPEC 의 custom:'td:*' 조각을 이 모듈의 render 로 넘긴다. 검증: node tests/topic-deep-sim.cjs */
(function (root) {
  'use strict';
  var R = root.ReportV2 = root.ReportV2 || {}, DOC = root.document;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var ez = function (t) { return typeof easySum === 'function' ? easySum(t) : t; };   // 엔진 요약 → 쉬운 문장(reading-feature.js 전역 함수)
  var yo = function (t) { return String(t || '').replace(/([가-힣])입니다\./g, function (m, c) { return c + ((c.charCodeAt(0) - 0xAC00) % 28 ? '이에요.' : '예요.'); }); };   // 2026-12-04 '~입니다.' → 해요체
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var EL = ['목', '화', '토', '금', '수'], EL_HJ = ['木', '火', '土', '金', '水'];
  var ROLE_RANK = { '용신': 4, '희신': 3, '한신': 2, '구신': 1, '기신': 0 };

  // ── 등급: 공용 기준(/luck-grade.js MantraLuckGrade) — 밝은 화면 색 ──
  function LG() { return root.MantraLuckGrade || (typeof require === 'function' ? require('../../luck-grade.js') : null); }
  function sig(key, v) { var G = LG(), g = G.metric(key, v); return { k: g.k, n: g.n, c: G.color(g, 'light') }; }
  var SUB = {
    windfall: { name: '횡재운', what: '뜻밖의 돈이나 기회가 들어오고, 그걸 지키는 운' }, business: { name: '사업운', what: '내 일을 벌이고 키워 가는 운' },
    job: { name: '취업운', what: '회사와 인연이 닿고 자리를 얻는 운' }, move: { name: '이직운', what: '자리를 옮길 기회가 오고, 옮겨서 나아지는 운' },
    career: { name: '직업운', what: '내가 잘하는 일이 잘 풀리는 운' }, marriage: { name: '결혼운', what: '함께할 마음이 깊어지고 배우자와 편안한 운' },
    family: { name: '부모·가족운', what: '가족에게 일이 생기거나 집안이 편안한 운' }, child: { name: '자식운', what: '자녀와 인연이 깊어지고 편안한 운' },
    social: { name: '대인·구설운', what: '사람을 만나는 일과 말·약속 때문에 생기는 다툼' }, noble: { name: '귀인운', what: '도와주는 사람이 나타나는 운' },
    study: { name: '학업운', what: '공부에 집중하고 배운 게 쌓이는 운' }, estate: { name: '문서·이사운', what: '계약이나 이사할 일이 생기고 잘 마무리되는 운' },
    wealth: { name: '재물운', what: '돈이 들어오고 안정되게 모이는 운' }, love: { name: '애정운', what: '만남이 생기고 관계가 편안해지는 운' },
  };

  // ── 스위치 ──
  var on = false, ready = false, rev = 0, waiters = [];
  function flagLocal() { try { var f = root.MANTRA_FLAGS; if (f && f.topicDeep === true) return true; var h = root.location && root.location.hostname || ''; if (/^(localhost|127\.0\.0\.1)$/.test(h) || /^[a-z0-9][a-z0-9-]*\.mantramanse\.pages\.dev$/i.test(h)) return /[?&]mantraFlags=[A-Za-z,]*\btopicDeep\b/.test(root.location.search || ''); } catch (e) { } return false; }
  var DEPS = ['/luck-grade.js?v=20261125-strict', '/compat-pair.js?v=20261220-fix', '/fengshui-data.js?v=20261220-card', '/fengshui-engine.js', '/wealth-career-data.js?v=20261220-card', '/wealth-career-data-2.js?v=20261220-card', '/wealth-career-data-3.js?v=20261220-card', '/wealth-career-jobs.js?v=20261220-card', '/wealth-career-roles.js?v=20261206', '/wealth-career.js?v=20261207-nm', '/region-data.js', '/region-reading-data.js', '/region-reading.js', '/wish-spots.js?v=20261220-card', '/weapon-data.js?v=20261210-pct', '/weapon.js?v=20261129-jt', '/job-weapon.js?v=20261231-per'];   // 마지막 셋: 직업 = 특기 × 쓰는 방식(2026-11-28)
  var spots = null;
  function loadScripts() {
    return DEPS.reduce(function (p, src) { return p.then(function () { return new Promise(function (ok) { var s = DOC.createElement('script'); s.src = src; s.async = false; s.onload = ok; s.onerror = ok; DOC.head.appendChild(s); }); }); }, Promise.resolve());
  }
  function getJson(u, ms) { return new Promise(function (ok) { var d = false, fin = function (v) { if (!d) { d = true; ok(v); } }; setTimeout(function () { fin(null); }, ms); try { fetch(u).then(function (r) { return r.ok ? r.json() : null; }).then(fin, function () { fin(null); }); } catch (e) { fin(null); } }); }
  function init() {
    if (!DOC || typeof fetch === 'undefined') return;
    var local = flagLocal();
    (local ? Promise.resolve(true) : (root.MantraLastGood ? root.MantraLastGood.json('/api/luck-flags', 5000, function (d) { return !!(d && typeof d === 'object' && Number.isInteger(d.version)); }) : getJson('/api/luck-flags', 4000)).then(function (d) { return !!(d && d.topicDeep === true); })).then(function (v) {
      if (!v) return; on = true;
      return Promise.all([loadScripts(), getJson('/api/wish-spots', 4000).then(function (d) { spots = d && d.enabled && Array.isArray(d.spots) ? d.spots : null; })]).then(function () { ready = true; rev++; waiters.splice(0).forEach(function (f) { try { f(); } catch (e) { } }); });
    });
  }

  // ── 공통 조각 ──
  function D() { return R.Deep; }
  function bar(label, v, o) { var Dp = D(); if (Dp && Dp.bar) return Dp.bar(label, v, o); return '<div class="dp-bar' + (o && o.cls ? ' ' + o.cls : '') + '"><span class="dp-bl">' + esc(label) + '</span><span class="dp-bt"><i style="width:' + Math.round(clamp(v, 0, 100)) + '%' + (o && o.color ? ';background:' + o.color : '') + '"></i></span><b>' + esc(o && o.text != null ? o.text : Math.round(v)) + '</b></div>'; }
  function box(cap, lead, body) { return '<section class="dp-embed dp td-blk"><div class="cap">' + esc(cap) + '</div>' + (lead ? '<p class="lead">' + lead + '</p>' : '') + body + '</section>'; }
  // 오행 색(2026-11-25, /luck-element-theme.js — 만세력·타임라인·상세풀이 타이밍 그래프와 같은 기준): 막대 색 = 그 시기에 두드러지는 오행(길흉 아님), 등급은 숫자 옆 보조
  var EL_COL = ['#46C27E', '#F2604F', '#EDBB3A', '#C9CED9', '#6A8FEA'];
  function LT() { return root.MantraLuckTheme || null; }
  function elOf(M, x) { var T = LT(); if (!T || !x) return null; try { var m = T.mainEl(M, x); return m ? m.el : null; } catch (e) { return null; } }
  function elLegend(key) { var T = LT(); if (!T) return ''; var L = T.legendFor ? T.legendFor(key) : T.LEGEND; return '<p class="td-elleg">' + L.map(function (g) { return '<span><i style="background:' + EL_COL[g.el] + '"></i><b>' + g.hanja + ' ' + g.name + '</b> ' + esc(g.nature || g.words.slice(0, 2).join('·')) + (g.nature ? ' <small style="opacity:.7">' + esc(g.words.slice(0, 2).join('·')) + '</small>' : '') + '</span>'; }).join('') + '<small>막대 색 = 그 시기에 두드러지는 기운(길흉 아님) · 막대 길이 = 점수 · 숫자 옆 좋음·무난·조심 = 점수 등급(보조)</small></p>'; }
  function chip(s) { return '<span class="td-chip" style="background:' + s.c + '">' + esc(s.n) + '</span>'; }
  function who(H) { return H.name ? esc(H.name) + '님' : '당신'; }
  function rolesOf(ch) { var u = ch.unified && ch.unified.roles; if (u) { var o = {}; Object.keys(u).forEach(function (k) { o[k] = u[k] ? String(u[k]).replace(/^조건부 /, '') : u[k]; }); return o; } return (ch.yong && ch.yong.roles) || (ch.yongAll && ch.yongAll.eokbu && ch.yongAll.eokbu.roles) || {}; }   // 2026-11-20: 통합 용신 우선(만세력·서사와 같은 출처)

  /* ① 그래프 지표: 앞으로 10년(세운) 또는 12개월(월운) — 등급 · TOP 3 · 엔진 요약·근거 */
  function subTiming(H, key, scope) {
    var M = H.M, ch = H.ch, Y = (H.sd && H.sd.nowYear) || new Date().getFullYear(), S = SUB[key]; if (!M || !ch || !S) return null;
    var list = [], lv = scope === 'month' ? 'wolun' : 'seun';
    if (scope === 'month') { var all = M.wolun(ch, Y).concat(M.wolun(ch, Y + 1)), now = H.now || Date.now(), ci = 0; all.forEach(function (x, i) { if (x.startMs <= now) ci = i; }); list = all.slice(ci, ci + 12); }
    else list = M.seunRange(ch, Y, Y + 9);
    var rows = list.map(function (x, i) {
      var d; try { d = M.evaluateDomainLuck(ch, x, lv); } catch (e) { return null; }
      var o = d && d[key]; if (!o) return null;
      var v = Math.round(clamp(o.score, 0, 100)), kd = new Date(x.startMs + 9 * 3600e3), label = scope === 'month' ? (kd.getUTCMonth() + 1) + '월 ' + kd.getUTCDate() + '일~' : x.year + '년';   // 2026-12-06 사주 달은 절기에 바뀌어 '12월인데 11월?' — 시작 날짜로
      return { i: i, x: x, v: v, s: sig(key, v), el: elOf(M, x), label: label, gz: M.gzNameK ? M.gzNameK(x) : '', age: scope === 'month' ? null : x.year - ch.solar.y, sum: o.summary || '', why: (o.reasons || [])[0] || '', loss: o.loss || null };
    }).filter(Boolean);
    if (rows.length < 3) return null;
    var top = rows.slice().sort(function (a, b) { return b.v - a.v || a.i - b.i; }).slice(0, 3), low = rows.slice().sort(function (a, b) { return a.v - b.v || a.i - b.i; })[0];
    var star = top.map(function (r) { return r.i; }), unit = scope === 'month' ? '달' : '해';
    var body = '<div class="dp-bars">' + rows.map(function (r) { var sk = star.indexOf(r.i); return bar((sk >= 0 ? '★' + (sk + 1) + '위 ' : '') + r.label + (r.gz ? ' ' + r.gz : ''), r.v, { text: r.v + ' · ' + (r.el != null ? LT().EL_H[r.el] + ' · ' : '') + r.s.n, color: r.el != null ? EL_COL[r.el] : r.s.c, cls: (sk >= 0 ? 'td-star ' : '') + 'td-g-' + (r.s.k || '') }); }).join('') + '</div>';   // 2026-12-06 등급 글자: 좋음 초록·조심 빨강
    if (rows.some(function (r) { return r.el != null; })) body = elLegend(key) + body;
    // 지표 풀이(2026-11-25, 만세력·타임라인과 같은 기준): 등급별 한 줄(gradeLine) + 그 시기 오행을 이 지표 말로(readDomain) — 엔진 '무난' 요약이 등급과 엇갈리면 등급 한 줄만
    var cnt = { good: 0, ok: 0, care: 0 }; rows.forEach(function (r) { cnt[r.s.k] = (cnt[r.s.k] || 0) + 1; });
    var gl = function (r) { var T = LT(); return T && T.gradeLine ? T.gradeLine(key, r.s.k) : ''; };
    var calm = function (r) { return /무난|뚜렷한 쏠림이 없/.test(r.sum) && r.s.k !== 'ok'; };
    var rd = function (r) { var T = LT(); if (!T || !T.readDomain) return null; try { return T.readDomain(M, ch, r.x, lv, key, { score: r.v, name: S.name, grade: r.s.k }); } catch (e) { return null; } };
    // 2026-12-04 가독성: '~입니다' → 해요체, 실천 줄은 '토 기운 — 할 일' 한 줄, 근거(내부 점수·용신 기준)는 화면에서 빼고 title 로만
    var said = function (r) { var g = gl(r), t = calm(r) || !r.sum ? '' : yo(ez(r.sum)); return esc(g) + (g && t ? ' ' : '') + esc(t); };
    var how = function (r) { var d = rd(r); return d ? '<br><small class="td-how"><b>' + esc(d.hanja + ' ' + d.elName + ' 기운') + '</b> — ' + esc(yo(d.recommend[0] || d.words.join('·'))) + '</small>' : ''; };
    body += '<p class="td-note">' + (scope === 'month' ? '앞으로 12개월' : '앞으로 10년') + ' 등급: <b>좋음 ' + cnt.good + unit + '</b> · 무난 ' + cnt.ok + unit + ' · <b>조심 ' + cnt.care + unit + '</b> <span class="td-mut">(이 사주의 평소 ' + esc(S.name) + '과 견준 등급)</span></p>';
    // 2026-12-06 읽기 쉽게: TOP 3 를 순위 카드로, 같은 문장은 한 번만, 해 볼 일은 따로 한 줄. 강조는 빨강
    var seenS = {}, uniq = function (t) { return String(t || '').split(/(?<=요\.)\s+/).filter(function (x) { x = x.trim(); if (!x || seenS[x]) return false; seenS[x] = 1; return true; }).join(' '); };
    var saidU = function (r) { var g = gl(r), t = calm(r) || !r.sum ? '' : yo(ez(r.sum)); return esc(uniq((g ? g + ' ' : '') + t)); };
    var howU = function (r) { var d = rd(r); if (!d) return ''; var t = uniq(yo(d.recommend[0] || d.words.join('·'))); return t ? '<p class="td-do"><b>' + esc(d.hanja + ' ' + d.elName + ' 기운') + '</b> — ' + esc(t) + '</p>' : ''; };
    body += '<h4 class="td-h">' + esc(S.name) + '이 가장 살아나는 ' + unit + ' TOP 3</h4><ol class="td-top">' + top.map(function (r, n) {
      return '<li class="td-topc' + (n === 0 ? ' is-top' : '') + '"' + (r.why ? ' title="' + esc('근거: ' + r.why) + '"' : '') + '><div class="td-toph"><b class="td-rk">' + (n + 1) + '위</b><b class="td-when">' + esc(r.label) + (r.age != null ? ' (' + r.age + '세)' : '') + '</b>' + chip(r.s) + '<span class="td-sc">' + r.v + '점</span></div>' + (function () { var t = saidU(r), h = howU(r); return (t ? '<p class="td-say">' + t + '</p>' : '') + h + (!t && !h ? '<p class="td-say td-mut">위 순위와 비슷한 ' + unit + '예요. 같은 방식으로 챙기면 돼요.</p>' : ''); })() + '</li>';
    }).join('') + '</ol>' + (top[0].s.k !== 'good' ? '<p class="td-mut">이 기간에는 ' + esc(S.name) + ' 좋음인 ' + (unit === '달' ? '달이' : '해가') + ' 없어서, 그중 점수가 높은 ' + (unit === '달' ? '달을' : '해를') + ' 골랐어요.</p>' : '');
    var warn = '<div class="td-warnbox"><p class="td-wh"><b>' + (low.s.k === 'care' ? '가장 조심할 ' : '상대적으로 가장 약한 ') + unit + '</b>: ' + esc(low.label) + ' ' + chip(low.s) + ' <span class="td-sc">' + low.v + '점</span></p><p class="td-say">' + saidU(low) + '</p>' + howU(low);
    if (key === 'windfall') {
      var lossTop = rows.filter(function (r) { return r.loss; }).sort(function (a, b) { return b.loss.score - a.loss.score; }).slice(0, 2);
      if (lossTop.length) warn += '<p class="td-wh"><b>뜻밖의 재물 손실 위험이 큰 ' + (scope === 'month' ? '달' : '해') + '</b> ' + lossTop.map(function (r) { return esc(r.label) + '(손실 위험 ' + r.loss.score + '점)'; }).join(', ') + '</p><p class="td-say">이때는 보증을 서거나 위험한 투자, 큰돈 쓰는 일을 결정하기 전에 한 번 더 확인하세요.</p>';
    }
    body += warn + '</div>';
    var lead = who(H) + '의 <b>' + esc(S.name) + '</b>(' + esc(S.what) + ')을 ' + (scope === 'month' ? '앞으로 12개월' : '앞으로 10년') + ' 동안 살펴봤어요. 막대가 길수록 점수가 높고, 옆에 좋음·무난·조심을 함께 적었어요. 막대 색은 그때 두드러지는 기운이에요.';
    return box((scope === 'month' ? '앞으로 12개월 ' : '앞으로 10년 ') + S.name + ' 그래프', lead, body + '<p class="td-foot">점수는 시기끼리 견줘 보려고 매긴 것이고, 어떤 일이 일어난다고 예측하는 건 아니에요.</p>');
  }

  /* ② 직업·활동 적성(wealth-career.js) */
  function wcOf(H) { var W = root.MantraWealthCareer; if (!W || !H.M || !H.ch) return null; if (H.__wc) return H.__wc; try { H.__wc = W.build(H.M, H.ch, { name: H.name || '' }); } catch (e) { H.__wc = null; } return H.__wc; }
  // 2026-12-06 직업 추천 3판과 같은 원칙: 많은 기운·구조 점수(wealth-career s1)에, 그 방식을 이끄는 기운이 나를 거드는지(용신·희신)
  //  지치게 하는지(기신·구신)를 겹쳐 순서를 정한다. 원래 점수만 보면 300명 중 136명이 부담 기운 방식을 1위로 받았다.
  var INC_MAIN = { prod: [1], biz: [2], tech: [4, 1], org: [3, 4], edu: [4, 1], net: [0] }, INC_UF = { 용신: 2, 희신: 1, 한신: 0, 구신: -1, 기신: -2 };
  var INC_COST = { prod: '혼자 다 만들어 내려 하지 말고 마감과 분량을 나눠 잡으세요.', biz: '크게 벌이기 전에 버틸 돈이 얼마인지, 언제 그만둘지부터 정해 두세요.', tech: '혼자 파고들기만 하지 말고 결과를 보여 줄 자리를 정해 두세요.', org: '책임을 다 짊어지지 말고 맡을 범위를 분명히 정해 두세요.', edu: '준비에만 오래 머물지 말고 짧게 자주 전하는 쪽으로 가세요.', net: '사람에게 쓰는 시간과 돈의 한도를 먼저 정해 두세요.' };
  function incomeRows(H) {
    var wc = wcOf(H); if (!wc || !wc.s1 || !wc.s1.rows) return null;
    var ch = H.ch, ro = ch && ch.unified && ch.unified.roles || {}, dEl = ch && ch.pillars ? Math.floor(ch.pillars.day.s / 2) % 5 : 0;
    var rf = function (g) { var r = INC_UF[String(ro[(dEl + g) % 5] || '').replace(/^조건부 /, '')]; return r == null ? 0 : r; };
    return wc.s1.rows.map(function (r) {
      var m = INC_MAIN[r.id] || [], r0 = m.length ? rf(m[0]) : 0, r1 = m.length > 1 ? rf(m[1]) : r0;
      var v = r.score * (r0 < 0 ? (r1 >= 0 ? 0.8 : 0.6) : 1) + (r0 > 0 ? 4 * r0 : 0) + (m.length > 1 && r1 > 0 ? 2 : 0);
      return Object.assign({}, r, { base: r.score, score: Math.round(clamp(v, 0, 100)), burden: r0 < 0, helps: r0 > 0 });
    }).sort(function (a, b) { return b.score - a.score || b.base - a.base; });
  }
  function income(H) {
    var rows = incomeRows(H); if (!rows) return null;
    // 2026-12-06 읽기 쉽게: 한눈 순위판 → 3위까지 카드(쉬운 뜻 + 명리 근거는 접기) → 나머지 접기
    var body = rkBoard(rows.map(function (r) { return { name: r.name, score: r.score, note: r.burden ? '오래 하면 소모 큼' : r.qualified ? '' : '조건 일부 부족' }; })) +
      rkCards(rows, 3, function (r, n) {
        return rkCard(n, r.name, r.score + '점', '<p class="rk-d">' + esc(INC_PLAIN[r.id] || '') + (r.qualified ? '' : ' 다만 이렇게 벌 때 필요한 힘 중 일부가 사주에서 약한 편이에요.') + '</p>' +
          (r.helps ? rkLine('오래 가는 정도', '이렇게 벌 때 쓰는 기운이 나를 도와주는 쪽이라, 오래 해도 덜 지쳐요.') : '') +
          (r.burden ? rkLine('오래 하려면', '이렇게 벌 때 쓰는 기운이 나를 지치게 하는 쪽이라, 오래 하면 힘들어져요. ' + (INC_COST[r.id] || '')) : '') +
          (r.evidence && r.evidence.length ? '<details class="rk-basis"><summary>명리 근거 보기</summary><ul class="dp-ul">' + r.evidence.slice(0, 3).map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('') + '</ul></details>' : ''));
      });
    return box('나에게 맞는 돈 버는 방식 순위', '돈 버는 방식 ' + rows.length + '가지를 놓고, ' + who(H) + ' 사주가 무엇을 잘하고 오래 해도 덜 지치는지 견줘 봤어요. 점수가 높을수록 힘이 덜 들고 오래 할 수 있는 방식이에요.', body);
  }
  // 순위 공용 모양(reading-feature.css .rk-*): 한눈 순위판·카드·접기
  var INC_PLAIN = { tech: '기술이나 전문 지식 하나를 깊게 파서 그 값을 받는 방식이에요.', edu: '아는 것을 정리해 가르치고 전해서 버는 방식이에요.', prod: '직접 만들고 표현한 결과물로 버는 방식이에요.', org: '조직 안에서 자리와 책임을 맡아 버는 방식이에요.', net: '사람을 잇고 함께 일하면서 버는 방식이에요.', biz: '사고팔고 굴리면서 직접 장사·사업으로 버는 방식이에요.' };
  function rkBoard(items) { return '<ol class="rk-board">' + items.map(function (x, n) { return '<li class="rk-row' + (n === 0 ? ' is-top' : '') + (x.score == null ? ' no-s' : '') + '"><b class="rk-n">' + (n + 1) + '</b><span class="rk-name">' + esc(x.name) + (x.note ? ' <small>' + esc(x.note) + '</small>' : '') + '</span>' + (x.score == null ? '' : '<span class="rk-bar" aria-hidden="true"><i style="width:' + Math.round(clamp(x.score, 4, 100)) + '%"></i></span><b class="rk-s">' + Math.round(x.score) + '<small>점</small></b>') + '</li>'; }).join('') + '</ol>'; }
  function rkCard(n, name, score, inner) { return '<section class="dp-embed dp rk-card' + (n === 0 ? ' is-top' : '') + ' dp-job"><div class="rk-head"><small class="dp-rank rk-badge">' + (n + 1) + '위</small><h4>' + esc(name) + '</h4>' + (score ? '<span class="rk-score"><b>' + esc(score) + '</b></span>' : '') + '</div>' + inner + '</section>'; }
  function rkCards(rows, open, fn) { var out = rows.slice(0, open).map(fn).join(''); if (rows.length > open) out += '<details class="rk-more"><summary>' + (open + 1) + '위부터 ' + rows.length + '위까지 더 보기</summary>' + rows.slice(open).map(function (r, k) { return fn(r, open + k); }).join('') + '</details>'; return out; }
  function rkLine(k, t) { return t ? '<p class="rk-line"><span class="rk-k2">' + esc(k) + '</span>' + esc(t) + '</p>' : ''; }
  // 직업 = 특기 × 쓰는 방식(/job-weapon.js — 만세력 특기·적성 SECTION 03·커리어 주특기 블록과 같은 판정). 주특기가 없거나 미확정이면 null
  function jwOf(H, n) { var J = root.MantraJobWeapon; if (!J || !H.M || !H.ch) return null; var k = '__jw' + (n || 6); if (H[k] !== undefined) return H[k]; var r = null; try { r = J.judge(H.M, H.ch, { n: n || 6 }); } catch (e) { r = null; } H[k] = r && r.ok && r.jobs.length ? r : null; return H[k]; }
  function jwLead(jw) { return '타고난 특기 ' + jw.weapon.elK + '(' + jw.weapon.title + ')' + (/[목금]/.test(jw.weapon.elK) ? '을' : '를') + ' ① ' + jw.pick[0].name + (jw.pick[1] ? ' ② ' + jw.pick[1].name : '') + ' 방식으로 쓰는 직업을 골랐어요.' + (jw.leadPlain ? ' ' + jw.leadPlain : '') + jw.pick.filter(function (p) { return p.condPlain; }).map(function (p) { return ' ' + p.name + ': ' + p.condPlain + '.'; }).join(''); }
  function jwBrief(H) {
    var jw = jwOf(H, 4); if (!jw) return null;
    var body = '<ol class="td-ol">' + jw.jobs.map(function (x) { return '<li><b>' + esc(x.name) + '</b> <span class="td-mut">' + esc((x.mat > 0 ? jw.weapon.elK + ' 특기 × ' : '') + x.way.name) + '</span></li>'; }).join('') + '</ol>';
    return box('특기와 쓰는 방식으로 본 맞는 일', '같은 재능도 가르치는 사람, 만드는 사람, 파는 사람으로 갈려요. ' + who(H) + ' 사주는 ' + jw.weapon.elK + '(' + jw.weapon.title + ')라는 특기를 ' + jw.pick.map(function (p) { return p.name; }).join('·') + ' 쪽으로 쓸 때 힘이 덜 들고 일도 잘 풀려요. 자세한 직업 순위는 커리어운 ‘나는 어떤 일을 해야 잘할까?’에 있어요.', body);
  }
  function jobs(H, n) {
    var jw = jwOf(H, n || 10);
    if (jw) { var BR0 = { license: '자격·면허 필요', experience: '경력·작업물 필요', open: '누구나 시작 가능' };
      // 2026-12-06 읽기 쉽게: 한눈 순위판(직업 이름·쓰는 방식) → 3위까지 카드(하는 일·버는 구조·조심할 점 이름표) → 나머지 접기
      var bodyJ = (jw.weaponNote ? '<p class="rk-d">' + esc(jw.weaponNote) + '</p>' : '') + rkBoard(jw.jobs.map(function (x) { return { name: x.job.name, score: null, note: x.role ? '그중 ' + x.role.n : x.way.name }; })) + rkCards(jw.jobs, 3, function (x, n) { var j = x.job;
        return rkCard(n, j.name, '', '<p class="td-mut">' + esc([x.way.name + (x.mat > 0 ? ' · ' + jw.weapon.elK + ' 특기' : ''), BR0[j.barrier] || ''].filter(Boolean).join(' · ')) + '</p>' + (x.role ? rkLine('나에게 맞는 갈래', x.role.n + ' — ' + x.role.d) : '') + (x.avoidRole ? rkLine('피하면 좋은 갈래', x.avoidRole.n + ' — ' + x.avoidRole.d) : '') + (x.costNote ? rkLine('오래 하려면', x.costNote) : '') + rkLine('하는 일', j.how) + rkLine('돈 버는 방법', j.income) + rkLine('조심할 점', j.caution) + rkLine('시작하는 길', j.path) + (x.why ? '<details class="rk-basis"><summary>명리 근거 보기</summary><p>' + esc(x.why + '이에요.') + '</p></details>' : '')); });
      return box('나에게 맞는 직업 TOP ' + jw.jobs.length, jwLead(jw), bodyJ + (jw.costly.length ? '<p class="td-mut">' + esc(jw.costly.map(function (x) { return x.name; }).join(', ') + ' 쪽은 특기를 쓸 수는 있지만 오래 하면 많이 지쳐서 순위를 내렸어요.') + '</p>' : '') + '<p class="td-foot">사주에 잘 맞는 일이라고 해서 바로 할 수 있다는 뜻은 아니에요. 필요한 자격은 시행 기관에서 최신 정보를 확인하세요.</p>'); }
    var wc = wcOf(H); if (!wc || !wc.s3 || !wc.s3.jobs || !wc.s3.jobs.length) return null;
    var list = wc.s3.jobs.slice(0, n || 10), BR = { license: '자격·면허 필요', experience: '경력·작업물 필요', open: '누구나 시작 가능' };
    var fitOf = function (j) { return j._fit && j._fit.total != null ? j._fit.total : null; };
    var body = rkBoard(list.map(function (j) { return { name: j.name, score: fitOf(j), note: j.typeName || '' }; })) + rkCards(list, 3, function (j, i) {
      var fit = fitOf(j);
      return rkCard(i, j.name, fit != null ? Math.round(fit) + '점' : '', '<p class="td-mut">' + esc([j.typeName, j.barrierLabel || BR[j.barrier] || '', (j.cats || []).map(function (c) { return c.name; }).slice(0, 2).join('·')].filter(Boolean).join(' · ')) + '</p>' +
        (j.link && j.link.text ? '<p class="rk-d">' + esc(j.link.text) + '</p>' : '') + rkLine('하는 일', j.how) + rkLine('돈 버는 방법', j.income) + rkLine('조심할 점', j.caution) + rkLine('시작하는 길', j.path));
    });
    return box('나에게 맞는 직업 TOP ' + list.length, '나에게 맞는 돈 버는 방식과 일하는 환경에 함께 맞는 직업을 골랐어요.', body + '<p class="td-foot">사주에 잘 맞는 일이라고 해서 바로 할 수 있다는 뜻은 아니에요. 필요한 자격은 시행 기관에서 최신 정보를 확인하세요.</p>');
  }
  // 2026-12-31 시기별 맞는 일(/job-weapon.js periods): 직업은 하나로 고정되지 않아 10년 흐름마다 앞세울 방식과 일을 보여 준다.
  //  장마다 보는 눈이 다르다(view): now 직업 · move 이직 · side 직장/창업 · plan 10년 전략(전체) · money 재산 · late 50세 이후
  var PV = {
    now: ['지금과 다음 10년에 맞는 일', '위 직업 순위는 타고난 바탕이에요. 여기에 시기의 흐름을 더하면 앞세울 일이 이렇게 달라져요.'],
    move: ['옮긴다면 어느 쪽으로', '이직이나 독립은 때만큼 방향이 중요해요. 시기마다 힘이 실리는 일이 달라요.'],
    side: ['시기별 직장형·내 일형', '평생 직장인, 평생 사장으로 정해지는 게 아니에요. 10년마다 어느 쪽에 힘이 실리는지 달라져요.'],
    plan: ['10년 단위로 보는 일의 전략', '평생 한 가지 일만 하지 않아요. 10년마다 들어오는 흐름에 따라 앞세우면 좋은 방식과 일이 달라져요.'],
    money: ['시기별로 돈이 되는 일하는 방식', '돈을 키우는 방법도 시기마다 달라요. 그때 힘이 실리는 방식으로 벌 때 덜 지치고 오래 가요.'],
    late: ['50세 이후에 맞는 일', '은퇴 뒤에도 일의 모양은 바뀌어요. 나이대별로 힘이 덜 드는 방식과 일을 골랐어요.'],
  };
  var OWN = { sell: 1, self: 1, make: 1 };
  // 그 10년에 새로 들어오는 것(십성 갈래)과 때에 맞는 행동 — 방향이 같은 시기끼리도 무엇이 달라지는지 보이게
  var BRING = ['함께하는 사람·경쟁·내 이름', '만들고 표현하는 일', '돈·거래·운영', '책임·직책·조직의 기준', '배움·자격·문서'];
  var ACT = { 순풍: '미뤄 둔 일을 시작하거나 자리를 넓혀도 좋아요.', 보통: '새로 벌이기보다 지금 일의 질을 올리기 좋아요.', 주의: '옮기거나 투자하기 전에 조건을 글로 확인하세요.', 부담: '수입이 끊기지 않게 지키면서, 다음 일을 작게 준비하세요.' };
  function periods(H, part) {
    var J = root.MantraJobWeapon; if (!J || !J.periods || !H.M || !H.ch) return null;
    var view = part && PV[part.view] ? part.view : 'plan', r = null;
    try { r = J.periods(H.M, H.ch, { count: view === 'plan' || view === 'late' ? 4 : view === 'side' ? 3 : 2, n: 3, fromAge: view === 'late' ? 50 : null }); } catch (e) { r = null; }
    if (!r) return null;
    var prev = null;
    var body = r.list.map(function (p) {
      var head = p.startAge + '~' + p.endAge + '세 (' + p.startYear + '~' + p.endYear + ')' + (p.current ? ' · 지금' : '');
      var jobs = p.jobs.map(function (j) { return j.name + (j.role ? '(' + j.role + ')' : ''); }).join(', ');
      var burden = p.burden.length ? rkLine('조심할 점', '‘' + p.burden.map(function (w) { return w.name; }).join('’·‘') + '’ 쪽에 끌리기 쉬운데, 오래 하면 많이 지쳐요. 크게 벌이기보다 작게 해 보세요.') : '';
      var lines = rkLine('앞세울 방식', p.main.name + ' · 곁들일 방식 ' + p.second.name) + rkLine('잘 맞는 일', jobs);
      if (view === 'move' && prev) lines += rkLine('옮기기 좋은 신호', prev.id === p.main.id ? '일하는 중심은 그대로라, 업종을 바꾸기보다 같은 방식으로 자리를 키우는 쪽이 맞아요.' : '중심이 ‘' + prev.name + '’에서 ‘' + p.main.name + '’ 쪽으로 옮겨 가요. ' + p.startAge + '세 앞뒤가 방향을 바꿔 볼 만한 때예요.');
      if (view === 'side') lines = rkLine('힘이 실리는 쪽', OWN[p.main.id] ? '내 이름을 걸고 만들거나 파는 일에 힘이 실려요. 부업이나 작은 사업으로 시험해 보기 좋아요.' : '조직이나 정해진 자격 안에서 자리를 잡는 일에 힘이 실려요. 혼자 다 벌이기보다 기반을 쌓는 편이 나아요.') + rkLine('어울리는 일', jobs);
      var bring = p.brought.map(function (w) { return BRING[w.g]; });
      if (bring.length) lines = rkLine('이때 새로 들어오는 것', bring.join(', ')) + lines;
      if (prev && prev.id === p.main.id && view !== 'move') lines += '<p class="td-mut">앞 시기와 큰 방향은 같아요. 달라지는 건 들어오는 것과 속도예요.</p>';
      lines += rkLine('이때 할 일', ACT[p.condition] || ACT['보통']);
      prev = p.main;
      return rkCard(0, head, '', '<p class="td-mut">' + esc(p.stance) + '</p>' + lines + burden);
    }).join('');
    return box(PV[view][0], PV[view][1], body + '<p class="td-foot">나이는 사주의 10년 흐름이 바뀌는 때를 기준으로 했어요. 그 일을 꼭 해야 한다는 뜻이 아니라, 옮기거나 새로 시작할 때의 참고예요.</p>');
  }
  function env(H) {
    var wc = wcOf(H); if (!wc || !wc.s2 || !wc.s2.axes) return null;
    var body = '<div class="td-axes">' + wc.s2.axes.map(function (a) {
      var t = function (l) { return (l && l[0] && l[0].text) || ''; }, why = [].concat(a.basis || []).slice(0, 1);
      return '<div class="td-axis"><small>' + esc(a.name) + '</small><b class="td-axl">' + esc(a.leanLabel || a.label || '') + '</b>' + (t(a.strength) ? '<p class="em-line is-good"><b>이럴 때 힘이 나요</b>' + esc(t(a.strength)) + '</p>' : '') + (t(a.burden) ? '<p class="em-line is-warn"><b>이럴 때 지쳐요</b>' + esc(t(a.burden)) + '</p>' : '') + (t(a.example) ? '<p class="td-axe"><span>잘 맞는 예</span>' + esc(t(a.example)) + '</p>' : '') + (why.length ? '<details class="rk-basis"><summary>명리 근거 보기</summary><p>' + esc(why[0]) + '</p></details>' : '') + '</div>';
    }).join('') + '</div>';
    return box('나에게 맞는 업무 환경 5가지', '같은 일도 어디서 하느냐에 따라 힘이 나기도 하고 지치기도 해요. 어떤 곳이 나와 맞는지 다섯 가지로 나눠 봤어요.', body);
  }
  function weak(H) {
    var wc = wcOf(H); if (!wc || !wc.s4 || !wc.s4.items || !wc.s4.items.length) return null;
    var t = function (l) { return (l && l[0] && l[0].text) || ''; };
    var body = '<ol class="td-rc">' + wc.s4.items.map(function (it, n) { return '<li class="td-rci is-warn2"><div class="td-rch"><b class="td-rcb">' + (n + 1) + '</b><b class="td-rcn">' + esc(t(it.title) || it.domain) + '</b></div><div class="td-rct"><span>' + esc(it.domain) + '</span>' + (it.levelLabel ? '<span class="is-bad">' + esc(it.levelLabel) + '</span>' : '') + '</div>' + (t(it.why) ? '<p class="td-rcp"><b>왜</b> ' + esc(t(it.why)) + '</p>' : '') + (t(it.scene) ? '<p class="td-rcm">이런 장면 — ' + esc(t(it.scene)) + '</p>' : '') + (t(it.fix) ? '<p class="em-line is-good"><b>이렇게 막아요</b>' + esc(t(it.fix)) + '</p>' : '') + '</li>'; }).join('') + '</ol>';
    return box('일에서 약해지기 쉬운 지점', '일을 하다 보면 약해지기 쉬운 점을 사주에서 골랐어요. 내 얘기가 아니다 싶으면 가볍게 넘기세요.', body);
  }
  function industry(H) {
    var FD = root.MantraFengshuiData; if (!FD || !FD.INDUSTRY || !H.ch) return null;
    var roles = rolesOf(H.ch), rows = FD.INDUSTRY.map(function (x, i) { var a = ROLE_RANK[roles[x.el]], b = ROLE_RANK[roles[x.sub]]; var JW = root.MantraJobWeapon, jf = null; try { jf = JW && JW.nameFit ? JW.nameFit(H.M, H.ch, x.name) : null; } catch (e) { jf = null; }   // 2026-12-07 직업 판정(일하는 방식)과 같은 쪽이면 더하고, 득이 안 되는 방식만이면 뺀다
      return { x: x, i: i, v: Math.round(20 + 15 * (a == null ? 2 : a) + 5 * (b == null ? 2 : b)) + (jf ? jf.adj : 0), jf: jf, r1: roles[x.el], r2: roles[x.sub] }; }).sort(function (a, b) { return b.v - a.v || a.i - b.i; });
    // 직업 판정의 중심 방식 업종은 '보완 필요' 칸에, 득이 안 되는 방식만인 업종은 '잘 맞는' 칸에 두지 않는다
    var goodRows = rows.filter(function (r) { return !(r.jf && r.jf.lock === 'bad'); }).slice(0, 4), warnRows = rows.filter(function (r) { return goodRows.indexOf(r) < 0 && !(r.jf && (r.jf.lock === 'good' || r.jf.lock === 'ok')); }).slice(-3);
    // 2026-12-06 카드: 주 기운이 나를 돕는지(초록)·지치게 하는지(빨강) 칩으로, 업종 설명은 한 줄
    var rt = function (r) { return /용신|희신|돕/.test(r || '') ? 'good' : /기신|구신|지치|부담/.test(r || '') ? 'bad' : ''; };
    var card = function (r, warn) { return { name: r.x.name, score: r.v, scoreLab: '맞는 정도', warn: warn, tags: [{ t: '주 기운 ' + EL[r.x.el] + '(' + EL_HJ[r.x.el] + ') · ' + (r.r1 || '-'), tone: rt(r.r1) }, { t: '보조 ' + EL[r.x.sub] + '(' + EL_HJ[r.x.sub] + ') · ' + (r.r2 || '-'), tone: rt(r.r2) }, r.jf && r.jf.adj ? { t: (r.jf.adj > 0 ? '일하는 방식 ‘' + r.jf.wayName + '’ 쪽 +' : '득이 안 되는 방식 ‘' + r.jf.wayName + '’ 쪽 ') + r.jf.adj, tone: r.jf.adj > 0 ? 'good' : 'bad' } : ''], say: r.x.note || '' }; };
    var body = '<h4 class="td-h">잘 맞는 업종</h4>' + rcards(goodRows.map(function (r) { return card(r, false); })) +
      '<h4 class="td-h td-h-warn">일하는 방법을 바꿔야 오래 가는 업종</h4><p class="td-note">하면 안 된다는 뜻은 아니에요. 오래 하면 지치기 쉬운 업종이라, 혼자 다 하지 말고 사람과 시간을 나눠 써야 오래 할 수 있어요.</p>' + rcards(warnRows.slice().reverse().map(function (r) { return card(r, true); })).replace(/td-rci is-top/, 'td-rci') .replace(/class="td-rcb">\d위/g, 'class="td-rcb">주의');
    return box('내 사주와 맞는 업종 순위', '업종마다 많이 쓰는 기운이 달라요. 그 기운이 ' + who(H) + '을 도와주는지, 지치게 하는지를 보고 순위를 매겼어요.' + (rows.some(function (r) { return r.jf && r.jf.adj; }) ? ' 앞에서 추천한 직업과 일하는 방식이 같은 업종은 점수를 더하고(중심 방식 +15·곁 방식 +8), 나에게 득이 안 되는 방식만 쓰는 업종은 뺐어요(−12).' : '') + '', body + '<p class="td-foot">업종을 오행으로 나눈 것은 전통 분류를 따른 참고용이에요. 실제로 사업이 될지는 상권과 시장을 조사해 보는 게 더 중요해요.</p>');
  }

  /* ③ 궁합: 2026-12-07 사용자 요청 "만세력 궁합 탭과 이 사이트가 연결되면 안 돼, 서로 다른 공간" → 이 풀이 전용 목록(mantra-report-v1-partners)만 읽고 쓴다. 만세력 목록(mantra-manse-v1-partners)은 읽지도 쓰지도 않는다. */
  var PR_KEY = 'mantra-report-v1-partners', REL_NAME = { lover: '연인·부부', work: '직장·동업', friend: '친구', family: '가족' };
  // 2026-12-07 인연운 '그 사람과 나의 궁합'(love-compat.js)도 같은 목록을 쓴다. 그쪽 옛 목록(mt_love_compat_partners)은 처음 한 번 합쳐 옮긴다.
  var PR_OLD = 'mt_love_compat_partners', PR_CAP = 8;
  var prKey = function (x) { return [x.name, x.year, x.month, x.day, x.hourUnknown ? '-' : x.hour, x.minute, x.gender, x.calendar].join('|'); };   // love-compat keyOf 와 같은 열쇠
  var prParse = function (s) { try { var l = JSON.parse(s || '[]'); return Array.isArray(l) ? l.filter(function (x) { return x && typeof x === 'object'; }) : []; } catch (e) { return []; } };
  function prWrite(l) { try { root.localStorage.setItem(PR_KEY, JSON.stringify(l)); } catch (e) { } }
  function partners() {
    var LS; try { LS = root.localStorage; } catch (e) { } if (!LS) return [];
    var l = prParse(LS.getItem(PR_KEY)), old = null; try { old = LS.getItem(PR_OLD); } catch (e) { }
    if (old != null) {
      var seen = {}; l.forEach(function (x) { seen[prKey(x)] = 1; });
      prParse(old).forEach(function (x) { if (!seen[prKey(x)]) { seen[prKey(x)] = 1; l.push(x); } });
      l = l.slice(0, PR_CAP); prWrite(l); try { LS.removeItem(PR_OLD); } catch (e) { }
    }
    return l;
  }
  // 같은 이름(또는 같은 사람)을 다시 넣으면 덮어쓴다. 새 사람인데 8명이 차 있으면 저장하지 않고 '가득 참'을 돌려준다
  function savePartner(rec) {
    var l = partners(), same = function (x) { return prKey(x) === prKey(rec) || (rec.name && x.name === rec.name); };
    var rest = l.filter(function (x) { return !same(x); });
    if (rest.length === l.length && l.length >= PR_CAP) return 'full';
    prWrite([rec].concat(rest).slice(0, PR_CAP)); return 'ok';
  }
  function delPartner(i) { var l = partners(); if (i >= 0 && i < l.length) { l.splice(i, 1); prWrite(l); } }
  // 저장한 사람 칩: 누르면 그 사람 궁합, ×는 목록에서 지우기
  function cpChips(id, list, idx) {
    return '<div class="td-cpt">' + list.map(function (x, i) { return '<span class="td-chipx"><button type="button" class="td-btn' + (i === idx ? ' on' : '') + '" data-td-cp="' + esc(id) + ':' + i + '">' + esc(x.name || '상대 ' + (i + 1)) + '</button><button type="button" class="td-x" data-td-cpdel="' + esc(id) + ':' + i + '" aria-label="' + esc(x.name || '상대 ' + (i + 1)) + ' 지우기">×</button></span>'; }).join('') + '</div>';
  }
  function leapMonthOf(y) { var M = root.Manse; if (!M || !M.lunarLeapMonth || !(y > 0)) return 0; try { return M.lunarLeapMonth(y) || 0; } catch (e) { return 0; } }
  // 윤달 칸: 음력이고 그 해 그 달에 윤달이 있을 때만 보인다(만세력·허브와 같은 규칙)
  function syncLeap(f) {
    var w = f.querySelector('[data-td-leap]'); if (!w) return;
    var cal = (f.elements.calendar || {}).value, y = +(f.elements.year || {}).value, m = +(f.elements.month || {}).value, lm = cal === 'lunar' ? leapMonthOf(y) : 0, ask = lm > 0 && m === lm;
    w.hidden = !ask; if (!ask && f.elements.leap) f.elements.leap.checked = false;
  }
  function partnerChart(M, me, p) {
    var i = me.input || {};
    return M.compute({ year: +p.year, month: +p.month, day: +p.day, hour: p.hourUnknown ? null : +p.hour, minute: +p.minute || 0, calendar: p.calendar || 'solar', leap: !!p.leap, gender: p.gender, lon: p.lon != null ? +p.lon : 126.98, timeMode: i.timeMode, jasi: i.jasi, sinsalBase: i.sinsalBase, model: i.model, school: i.school, combinationMode: i.combinationMode, climatePalaceMode: i.climatePalaceMode });
  }
  function evalPair(H, p, rel) { var PC = root.PairCompat; if (!PC || !H.M || !H.ch) return null; try { return PC.evaluate(H.M, H.ch, partnerChart(H.M, H.ch, p), rel || p.rel || 'lover', { a: H.name || '나', b: p.name || '상대' }); } catch (e) { return null; } }
  var cpSel = {};
  function compatForm(id, rel, H) {
    var myG = H && H.ch && ((H.ch.input && H.ch.input.gender) || H.ch.gender), g = cpSel.gender || (myG === 'F' ? 'M' : 'F');   // 처음엔 내 성별의 반대
    return '<form class="td-cpf" data-td-cpf="' + esc(id) + '" data-rel="' + esc(rel) + '"><p class="td-mut">상대의 생년월일을 넣으면 바로 계산해요. 입력한 정보는 이 기기에만 저장되고, 이 풀이에서만 쓰여요. 같은 이름으로 다시 넣으면 새 정보로 바뀌어요.</p>' +
      '<div class="td-cpr"><input name="name" placeholder="이름(선택)" maxlength="20"><select name="gender"><option value="F"' + (g === 'F' ? ' selected' : '') + '>여</option><option value="M"' + (g === 'M' ? ' selected' : '') + '>남</option></select><select name="calendar"><option value="solar">양력</option><option value="lunar">음력</option></select><label class="td-leap" data-td-leap hidden><input type="checkbox" name="leap"> 윤달</label></div>' +
      '<div class="td-cpr"><input name="year" inputmode="numeric" placeholder="년(예: 1993)" required><input name="month" inputmode="numeric" placeholder="월" required><input name="day" inputmode="numeric" placeholder="일" required><input name="hour" inputmode="numeric" placeholder="시(모르면 비움)"><input name="minute" inputmode="numeric" placeholder="분"></div>' +
      '<button type="submit" class="td-btn">궁합 보기</button><p class="td-err" hidden></p></form>';
  }
  function compat(H, rel, id) {
    if (!root.PairCompat) return null;
    var list = partners(), relN = REL_NAME[rel] || '연인·부부';
    if (!list.length) return box(relN + ' 궁합 보기', '아직 저장된 상대가 없어요. 상대 정보를 넣으면 ' + who(H) + '과의 궁합 점수와 항목별 이유를 바로 보여 드려요.', compatForm(id, rel, H));
    var idx = Math.min(cpSel[id] || 0, list.length - 1), p = list[idx], r = evalPair(H, p, rel);
    var tabs = cpChips(id, list, idx);
    if (!r) return box(relN + ' 궁합', '', tabs + '<p class="td-mut">이 상대의 궁합을 계산하지 못했어요. 생년월일을 확인해 주세요.</p>' + compatForm(id, rel, H));
    var g = r.grade || {}, items = (r.parts || []).slice(0, 8), rels = (r.relations || []).filter(function (x) { return x.txt && x.txt[1]; }).sort(function (a, b) { return (b.str || 0) - (a.str || 0); }).slice(0, 4);
    var body = tabs + '<div class="td-cph"><b class="td-cps">' + Math.round(r.score) + '</b><span>점 · ' + esc(g.name || '') + '</span></div>' +
      (r.best && r.worst ? '<p class="lead">가장 잘 맞는 곳은 <b>' + esc(r.best.label) + '</b>(' + Math.round(r.best.score) + '점), 가장 신경 쓸 곳은 <b>' + esc(r.worst.label) + '</b>(' + Math.round(r.worst.score) + '점)이에요.</p>' : '') +
      '<div class="dp-bars">' + items.map(function (it) { return bar(it.label || '', it.score, { text: Math.round(it.score) + '점' }); }).join('') + '</div>' +
      (rels.length ? '<h4 class="td-h">두 사주가 만나는 자리</h4><ul class="dp-ul">' + rels.map(function (x) { return '<li><b>' + esc(x.name) + ' · ' + esc(x.txt[1]) + '</b> — ' + esc(x.txt[2] || '') + (x.txt[3] ? '<br><small>이렇게: ' + esc(x.txt[3]) + '</small>' : '') + '</li>'; }).join('') + '</ul>' : '') +
      (r.stems && r.stems.aSeesB ? '<p class="td-note">' + who(H) + '에게 상대는 <b>' + esc(r.stems.aSeesB) + '</b>, 상대에게 ' + who(H) + '은 <b>' + esc(r.stems.bSeesA) + '</b>의 사람이에요.</p>' : '') +
      '<details class="td-more"><summary>다른 상대 추가하기</summary>' + compatForm(id, rel, H) + '</details>';
    return box(who(H) + ' × ' + (p.name || '상대') + ' · ' + relN + ' 궁합', '', body + '<p class="td-foot">궁합 점수는 사주로 본 참고용이에요. 두 사람이 앞으로 어떻게 될지를 정하지는 않아요.</p>');
  }
  function compatRank(H, rel, id) {
    var list = partners(); if (!root.PairCompat) return null;
    if (list.length < 2) return compat(H, rel, id);
    var rows = list.map(function (p, i) { var r = evalPair(H, p, rel); return r ? { p: p, i: i, v: Math.round(r.score), g: r.grade || {} } : null; }).filter(Boolean).sort(function (a, b) { return b.v - a.v; });
    var body = cpChips(id, list, -1) + rcards(rows.map(function (x) { return { name: x.p.name || '상대 ' + (x.i + 1), score: x.v, scoreLab: '궁합', tags: [(x.g.name || x.g.label) ? { t: x.g.name || x.g.label, tone: x.v >= 65 ? 'good' : x.v < 45 ? 'bad' : '' } : ''] }; })) + '<details class="td-more"><summary>다른 상대 추가하기</summary>' + compatForm(id, rel, H) + '</details>';
    return box('저장한 사람들과의 ' + (REL_NAME[rel] || '') + ' 궁합 순위', '여기서 저장한 ' + rows.length + '명을 같은 기준으로 비교했어요.', body);
  }

  // 2026-12-06 순위 카드(공간·명당·궁합 순위 공용): 1위는 초록 카드, 순위 배지·이름 크게·점수 오른쪽, 특징은 칩, 설명은 한 줄씩.
  //   tone: 'good' 초록 칩 · 'bad' 빨간 칩. open 개만 펼치고 나머지는 접는다.
  function rcards(items, open) {
    open = open || items.length;
    var one = function (x, n) {
      return '<li class="td-rci' + (n === 0 ? ' is-top' : '') + (x.warn ? ' is-warn' : '') + '"><div class="td-rch"><b class="td-rcb">' + esc(x.badge || (n + 1) + '위') + '</b><b class="td-rcn">' + esc(x.name) + '</b>' + (x.score != null ? '<span class="td-rcs">' + esc(x.scoreLab || '점수') + ' <b>' + x.score + '점</b></span>' : '') + '</div>' +
        (x.tags && x.tags.length ? '<div class="td-rct">' + x.tags.filter(Boolean).map(function (t) { return '<span' + (t.tone ? ' class="is-' + t.tone + '"' : '') + '>' + esc(t.t || t) + '</span>'; }).join('') + '</div>' : '') +
        (x.say ? '<p class="td-rcp">' + esc(x.say) + '</p>' : '') + (x.sub ? '<p class="td-rcm">' + x.sub + '</p>' : '') + (x.basis || '') + '</li>';
    };
    return '<ol class="td-rc">' + items.slice(0, open).map(one).join('') + '</ol>' + (items.length > open ? '<details class="td-more"><summary>' + (open + 1) + '위부터 ' + items.length + '위까지 더 보기</summary><ol class="td-rc" start="' + (open + 1) + '">' + items.slice(open).map(function (x, k) { return one(x, open + k); }).join('') + '</ol></details>' : '');
  }
  // 2026-12-07 사용자 요청 "여기는 명리적 근거랑 같이 보여줘야지": 방위·명당 순위 카드마다 '명리 근거 보기' 접기.
  //   근거 칸(class 에 basis·why-fold)은 쉬운 말 층(plain-terms)이 건드리지 않아 명리 용어 그대로 보인다.
  var MST = { wang: '왕(旺) — 태어난 달이 이 기운의 제철이라 가장 셉니다', sang: '상(相) — 태어난 달의 기운이 이 기운을 낳아 힘을 받습니다', hyu: '휴(休) — 이 기운이 태어난 달의 기운을 낳느라 한발 물러서 있습니다', su: '수(囚) — 이 기운이 태어난 달의 기운을 극하느라 힘이 묶여 있습니다', sa: '사(死) — 태어난 달의 기운에 극을 받아 가장 약합니다' };
  var LACK = { absent: '없음', low: '부족', ok: '적정', over: '많음' }, MODE_KO = { eokbu: '억부', johu: '조후', both: '억부·조후 병행' };
  function elBasis(H, elName, dir, md, extra) {
    var RR = root.MantraRegionReading, i = EL.indexOf(elName); if (!RR || !RR.read || i < 0) return '';
    var rd; try { rd = RR.read(H.M, H.ch, { direction: dir || '', element: elName }, { mode: md }); } catch (e) { return ''; }
    var ev = rd && rd.evidence, bs = (rd && rd.basis) || {}; if (!ev) return '';
    var gen = (i + 1) % 5, ctl = (i + 2) % 5, sc = ev.scores || {}, el = function (k) { return EL[k] + '(' + EL_HJ[k] + ')'; }, jo = function (k, a, b) { return el(k) + (k === 0 || k === 3 ? a : b); };   // 목·금 받침 있음
    var li = [
      '방위 오행: ' + (dir ? dir + ' → ' : '') + el(i) + ' 기운',
      '일간 기준 십성: ' + el(i) + ' = ' + (ev.grp || '-'),
      '억부: ' + (ev.eok || '해당 없음') + (bs.zone ? ' (일간 ' + bs.zone + (bs.help != null ? ', 도움 ' + bs.help + '점' : '') + ')' : ''),
      '조후: ' + (ev.johu || '해당 없음') + (bs.climate ? ' (한난 ' + bs.climate.temp + ' · 조습 ' + bs.climate.hum + ')' : ''),
      '판정 기준: ' + (MODE_KO[bs.mode] || MODE_KO[md] || '억부') + (bs.prio && bs.prio !== bs.mode ? ' → 우선 ' + (MODE_KO[bs.prio] || bs.prio) : '') + (rd.conflictOn ? ' · 억부와 조후가 엇갈림' : ''),
      '월령: ' + (bs.season ? bs.season + '(' + (bs.seasonEl || '') + ') 생 · ' : '') + (MST[ev.mstate] || ev.mstate || '-'),
      '원국 비율: ' + el(i) + ' ' + ev.pct + '% (' + (LACK[ev.lack] || ev.lack) + ')',
      '상생상극: ' + jo(i, '이', '가') + ' 생하는 ' + jo(gen, '은', '는') + ' 이 사주에 ' + (ev.feeds === 'good' ? '도움' : ev.feeds === 'bad' ? '부담' : '중립') + ' · ' + jo(i, '이', '가') + ' 극하는 ' + jo(ctl, '을', '를') + ' 누르는 것은 ' + (ev.ctl === 'helps' ? '도움(부담 기운을 눌러 줌)' : ev.ctl === 'harms' ? '부담(필요한 기운을 누름)' : '중립'),
      '방위 판정: 억부 ' + sc.eok + ' + 조후 ' + sc.johu + ' + 한난조습 ' + sc.climate + ' + 상생상극 ' + sc.flow + ', 월령 ×' + sc.season + ' → ' + sc.net + (rd.toneLabel ? ' (' + rd.toneLabel + ')' : '')
    ].concat(extra || []);
    return '<details class="reading-why-fold td-basis"><summary>명리 근거 보기</summary><ul class="dp-ul">' + li.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></details>';
  }
  var toneOfNet = function (v) { return v > 0 ? 'good' : v < 0 ? 'bad' : ''; };

  /* ④ 공간: 방위·지역·우리 집·명당 */
  function mode(H) { var a; try { a = H.M.methodAdvice(H.ch); } catch (e) { a = null; } return a && a.verdict === '병행' ? 'both' : a && a.verdict === '조후' ? 'johu' : 'eokbu'; }
  var TONE_V = { best: 3, good: 2, fit: 2, ok: 1, neutral: 1, mixed: 0, caution: -1, bad: -2, avoid: -2 };
  function dirs(H, kind) {
    var FD = root.MantraFengshuiData, RR = root.MantraRegionReading, F = root.MantraFengshui; if (!FD || !RR || !FD.PALACE) return null;
    var md = mode(H), RD = root.MantraRegionReadingData || {}, kua = null, stars = null;
    try { if (F && F.bazhai && F.birthYearFromChart) { var bz = F.bazhai({ birthYear: F.birthYearFromChart(H.ch), gender: H.ch.gender }); stars = bz && bz.personStars; kua = bz && bz.person; } } catch (e) { }
    var rows = FD.PALACE.map(function (p, i) { var t = RR.toneOfElement(H.M, H.ch, EL[p.el], md), st = stars && stars[i]; return { p: p, i: i, t: t, net: t.net || 0, st: st }; }).sort(function (a, b) { return b.net - a.net || a.i - b.i; });
    var body = rcards(rows.map(function (r, n) {
      var lab = (RD.TONE_LABEL || {})[r.t.tone] || r.t.tone, agree = r.st ? (r.st.good === (r.net > 0) ? '풍수(팔택)로 봐도 같은 방향이에요.' : '풍수(팔택)로는 다르게 나왔어요. 이럴 때는 사주 쪽을 먼저 보고, 풍수는 가볍게 참고하세요.') : '';
      return { name: r.p.dir + '쪽', warn: n === rows.length - 1 && r.net < 0, tags: [EL[r.p.el] + '(' + EL_HJ[r.p.el] + ') 기운', { t: '사주로 보면 ' + lab, tone: toneOfNet(r.net) }, r.st ? { t: '팔택 ' + r.st.name + (r.st.good ? '(길)' : '(흉)'), tone: r.st.good ? 'good' : 'bad' } : ''], say: agree, basis: elBasis(H, EL[r.p.el], r.p.dir + '쪽', md, r.st ? ['팔택: ' + (kua ? '본명괘 ' + (kua.gua || '') + '(' + (kua.groupName || '') + ') · ' : '') + r.p.dir + '쪽 = ' + r.st.name + (r.st.good ? '(길성)' : '(흉성)') + ' — 사주 판정과 점수를 합치지 않음'] : []) };
    }), 3);
    var lead = kind === 'biz' ? '사업할 곳을 찾을 때 지금 사는 곳에서 어느 방향이 좋은지 순위로 정리했어요. ' + who(H) + ' 사주의 ' + ({ eokbu: '힘의 균형(약한 쪽을 돕는 것)', johu: '온도·습도 균형', both: '힘의 균형과 온도·습도 균형' }[md]) + '을 기준으로 봤어요.' : '거처를 옮기거나 방을 고를 때 참고할 방향 순위예요. ' + who(H) + ' 사주의 ' + ({ eokbu: '힘의 균형(약한 쪽을 돕는 것)', johu: '온도·습도 균형', both: '힘의 균형과 온도·습도 균형' }[md]) + '을 기준으로 방향마다 나와 맞는지 따져 봤어요. 자세한 근거는 각 방향 아래 ‘명리 근거 보기’에 있어요.';
    return box(kind === 'biz' ? '사업장 방향 추천 순위' : '내 사주에 맞는 거주 방향 순위', lead + (kua ? ' 팔택은 본명괘 <b>' + esc(kua.gua || '') + '</b>(' + esc(kua.groupName || '') + ') 기준이에요.' : ''), body + '<p class="td-foot">사주와 풍수는 보는 방법이 서로 달라서, 점수를 합치지 않고 나란히 보여 드려요.</p>');
  }
  function regions(H) {
    var RG = root.MantraRegion, RR = root.MantraRegionReading; if (!RG || !RR || !RG.REGIONS) return null;
    var md = mode(H), rows = RG.REGIONS.map(function (r, i) { var t = RG.tradition(r), rd = null; try { rd = RR.read(H.M, H.ch, t, { region: r.name, mode: md }); } catch (e) { } var tn = RR.toneOfElement(H.M, H.ch, t.element, md); return { r: r, i: i, t: t, rd: rd, net: tn.net || 0 }; }).sort(function (a, b) { return b.net - a.net || a.i - b.i; });
    var top = rows.slice(0, 5), body = rcards(top.map(function (x) { return { name: x.r.name, tags: [x.t.direction + '쪽', x.t.element + ' 기운', x.rd && x.rd.toneLabel ? { t: x.rd.toneLabel, tone: toneOfNet(x.net) } : ''], say: x.rd && x.rd.headline ? (x.rd.headline.text || x.rd.headline) : '', sub: x.rd && x.rd.overall && x.rd.overall[0] ? esc(x.rd.overall[0].text) : '' }; }), 3);
    var last = rows[rows.length - 1];
    body += '<div class="td-warnbox"><p class="td-wh"><b>가장 신중하게 볼 지역</b>: ' + esc(last.r.name) + '(' + esc(last.t.direction) + '쪽)</p>' + (last.rd && last.rd.headline ? '<p class="td-wh">' + esc(last.rd.headline.text || last.rd.headline) + '</p>' : '') + '</div>';
    return box('내 사주에 맞는 지역 TOP 5', '전국 ' + rows.length + '개 시·도를 대전에서 본 방향에 따라 다섯 기운으로 나누고, ' + who(H) + '에게 필요한 기운과 견줘 봤어요.', body + '<p class="td-foot">' + esc(RG.NOTE || '지역의 기운은 방향에 따라 상징으로 붙인 것이고, 그 지역의 실제 생활 조건을 뜻하지는 않아요.') + '</p>');
  }
  function house(H) {
    var F = root.MantraFengshui; if (!F || !F.analyze) return null;
    // 2026-12-07 "사용자는 만세력의 존재를 몰라": 만세력에 저장한 집 정보(mantra-space-v1)를 읽지 않고, 만세력 입력 안내도 띄우지 않는다 → 이 풀이에서 집 정보를 받기 전까지는 블록을 숨긴다
    var sp = H.space || null;
    var c = sp && Array.isArray(sp.home) && sp.home.filter(function (x) { return x && x.facing !== '' && isFinite(+x.facing); })[0];
    if (!c) return null;
    var an; try { an = F.analyze({ ch: H.ch, facingDeg: +c.facing, builtYear: c.built || null, renovationYear: c.reno || null, evalYear: new Date().getFullYear(), form: Object.assign({}, c.form, { hazards: c.hazards }) }); } catch (e) { return null; }
    var xk = an.xuankong, good = xk.palaces.filter(function (p) { return p.idx < 8 && (p.shanTone > 0 || p.xiangTone > 0); }), bad = xk.palaces.filter(function (p) { return p.idx < 8 && p.shanTone < 0 && p.xiangTone < 0; });
    var body = '<p class="lead"><b>' + esc(xk.pattern.name) + '</b> — ' + esc(xk.pattern.text) + '</p><p class="td-mut">' + xk.period + '운 건물 · 지금 ' + xk.nowPeriod + '운 · 향 ' + esc(xk.facing.mt.label) + '</p>' +
      (good.length ? '<h4 class="td-h">힘을 받는 방위</h4><ul class="dp-ul">' + good.slice(0, 4).map(function (p) { return '<li><b>' + esc(p.dir) + '</b> — ' + esc(p.xiangTone > 0 ? p.xiangText : p.shanText) + '</li>'; }).join('') + '</ul>' : '') +
      (bad.length ? '<h4 class="td-h">보완이 필요한 방위</h4><ul class="dp-ul">' + bad.slice(0, 3).map(function (p) { return '<li><b>' + esc(p.dir) + '</b> — ' + esc(p.shanText) + '</li>'; }).join('') + '</ul>' : '') +
      (an.form && an.form.verdict ? '<p class="td-note">형세: ' + esc(an.form.verdict) + '</p>' : '');
    return box('우리 집 현공풍수 · ' + (c.name || '우리 집'), '저장한 집 정보로 현공비성·형세를 계산했어요.', body + '<p class="td-foot">산성은 사람과 건강을, 향성은 재물과 사회운을 나타내요. 풍수는 사는 곳을 살필 때 참고하는 것이고, 운세를 보장하지는 않아요.</p>');
  }
  function wish(H, wishId) {
    var WS = root.MantraWishSpots, RG = root.MantraRegion; if (!WS || !spots || !spots.length) return null;
    var base = null;   // 2026-12-07 만세력 지역 설정(mantra-region-v1)은 읽지 않는다 — 서로 다른 공간
    base = base ? { lat: base.lat, lon: base.lon, name: base.name } : RG && RG.REF ? { lat: RG.REF.lat, lon: RG.REF.lon, name: RG.REF.name } : null; if (!base) return null;
    var md = mode(H), rk; try { rk = WS.rank(H.M, H.ch, spots, base, wishId || 'general', { mode: md }); } catch (e) { return null; }
    var list = (rk && rk.items) || []; if (!Array.isArray(list) || !list.length) return null;
    var wn = ((WS.WISH || []).filter(function (w) { return w.id === wishId; })[0] || {}).name || '종합';
    // 2026-12-06 같은 이유 문장이 5곳에 되풀이되던 것: 모든 곳이 같은 이유면 위에 한 번만, 다르면 처음 나올 때만
    // 2026-12-06 이유를 문장 단위로 나눠: 다섯 곳 모두에 들어간 문장은 위에 한 번만, 카드에는 그 장소만의 문장만(같은 문장은 처음 나올 때만)
    var why1 = function (x) { var rs = (x.reasons || []).filter(function (t) { return !/^방위:|°/.test(t); })[0]; return rs ? yo(rs.replace(/\s*이 사주에서 [^.]*(억부|조후)[^.]*\./g, '')) : ''; };   // 억부·조후 역할 문장은 근거 접기로(쉬운 말 층이 '힘 맞추기 나를 지치게 하는 기운'처럼 깨뜨리던 문장)
    var top5 = list.slice(0, 5), sents = top5.map(function (x) { return why1(x).split(/(?<=[.다요])\s+/).filter(Boolean); });
    var common = (sents[0] || []).filter(function (t) { return sents.every(function (l) { return l.indexOf(t) >= 0; }); }), seenW = {};
    var body = (common.length ? '<p class="td-note"><b>' + (top5.length === 5 ? '다섯' : top5.length) + ' 곳에 공통으로</b> — ' + esc(common.join(' ')) + '</p>' : '') + rcards(top5.map(function (x, n) {
      // 2026-12-07 "근거가 나왔다 안 나왔다 한다. 다 나와야 돼": 앞 카드와 같은 이유라도 카드마다 그 장소의 이유를 보인다(공통 문장만 위로)
      var own = sents[n].filter(function (t) { return common.indexOf(t) < 0; });
      return { name: x.name, score: Math.round(x.score), scoreLab: '맞는 정도', tags: [x.typeName, x.direction ? x.direction + '쪽' : '', x.distKm != null ? x.distKm + 'km' : '', x.toneLabel ? { t: x.toneLabel, tone: /맞|좋|길/.test(x.toneLabel) ? 'good' : /피|흉|조심/.test(x.toneLabel) ? 'bad' : '' } : ''], say: own.join(' ') || sents[n].join(' '), sub: x.source && /^https?:\/\//.test(x.source.url || '') ? '<a href="' + esc(x.source.url) + '" target="_blank" rel="noopener">장소 출처 보기</a>' : '', basis: elBasis(H, x.element, x.direction ? x.direction + '쪽' : '', md, (x.reasons || []).slice(1).filter(Boolean).concat(x.parts && rk.weights ? ['맞는 정도 ' + Math.round(x.score) + '점 = 방위 ' + x.parts.dir + '×' + rk.weights.dir + '% + 소원 분야 ' + x.parts.wish + '×' + rk.weights.wish + '% + 장소 태그 ' + x.parts.tag + '×' + rk.weights.tag + '% + 거리 ' + x.parts.dist + '×' + rk.weights.dist + '%'] : [])) };
    }));   // 2026-12-04 각도·기준점 줄(방위: … 345.3°)은 빼고 쉬운 이유만
    return box('나의 소원성취 명당 TOP 5 · ' + wn, esc(base.name) + ' 기준이에요. 출처를 확인한 장소 중에서 ' + who(H) + ' 사주와 소원에 잘 맞는 곳을 점수가 높은 순서로 골랐어요.', body + '<p class="td-foot">점수는 장소끼리 견줘 보려고 매긴 것이고, 소원이 이루어진다고 보장하지는 않아요.</p>');
  }

  // ── 장 → 블록 ──
  var KINDS = {
    'td:sub': function (H, p) { return subTiming(H, p.key, p.scope || 'year'); }, 'td:income': income, 'td:jobs': function (H, p) { return jobs(H, p.n); }, 'td:periods': periods, 'td:env': env, 'td:weak': weak, 'td:industry': industry,
    'td:compat': function (H, p, id) { return compat(H, p.rel, id); }, 'td:compatRank': function (H, p, id) { return compatRank(H, p.rel, id); },
    'td:jw': function (H) { return jwBrief(H); }, 'td:dirs': function (H, p) { return dirs(H, p.kind); }, 'td:regions': regions, 'td:house': house, 'td:wish': function (H, p) { return wish(H, p.wish); },
  };
  var PLAN = {
    timeline_wealth_04: ['월급형·사업형 판단 근거', [{ custom: 'td:income' }, { custom: 'td:sub', key: 'business' }]],
    timeline_wealth_06: [null, [{ custom: 'td:sub', key: 'windfall' }]],
    timeline_wealth_08: ['투자 성향과 위험한 해', [{ custom: 'td:sub', key: 'windfall', scope: 'month' }]],
    timeline_wealth_09: ['돈 관계에서 사람 보기', [{ custom: 'td:sub', key: 'noble' }, { custom: 'td:compat', rel: 'work' }]],
    timeline_wealth_12: ['재산을 키우는 시기 전략', [{ custom: 'td:sub', key: 'estate' }, { custom: 'td:periods', view: 'money' }]],
    timeline_wealth_13: ['재물로 엮이는 사람과의 궁합', [{ custom: 'td:compatRank', rel: 'work' }]],
    timeline_wealth_15: ['재물 명당과 사업장 방향', [{ custom: 'td:wish', wish: 'wealth' }, { custom: 'td:dirs', kind: 'biz' }]],
    timeline_self_26: [null, [{ custom: 'td:jw' }, { custom: 'td:periods', view: 'now' }]],   // 2026-11-28 종합 '타고난 강점과 맞는 일'에 특기 × 쓰는 방식 요약
    timeline_career_01: [null, [{ custom: 'td:jobs', n: 10 }, { custom: 'td:periods', view: 'now' }]],
    timeline_career_02: ['돈이 되는 재능 순위', [{ custom: 'td:income' }]],
    timeline_career_03: ['직장·사업 판단 근거', [{ custom: 'td:env' }, { custom: 'td:sub', key: 'job' }, { custom: 'td:periods', view: 'side' }]],
    timeline_career_04: ['리더·전문가 판단 근거', [{ custom: 'td:env' }]],
    timeline_career_05: ['업종 순위', [{ custom: 'td:industry' }]],
    timeline_career_07: ['조직에서 약해지는 지점', [{ custom: 'td:weak' }]],
    timeline_career_08: [null, [{ custom: 'td:sub', key: 'move' }, { custom: 'td:periods', view: 'move' }]],
    timeline_career_09: ['사업을 벌이기 좋은 해와 방향', [{ custom: 'td:sub', key: 'business' }, { custom: 'td:dirs', kind: 'biz' }]],
    timeline_career_12: ['10년 커리어 그래프', [{ custom: 'td:periods', view: 'plan' }, { custom: 'td:sub', key: 'career' }, { custom: 'td:sub', key: 'study' }]],
    timeline_career_13: ['일로 엮이는 사람과의 궁합', [{ custom: 'td:sub', key: 'noble' }, { custom: 'td:compatRank', rel: 'work' }]],
    timeline_career_15: ['커리어 명당', [{ custom: 'td:wish', wish: 'career' }, { custom: 'td:regions' }]],
    timeline_self_33: ['50세 이후에 맞는 일', [{ custom: 'td:periods', view: 'late' }]],
    timeline_love_03: ['사람이 붙고 떨어지는 해', [{ custom: 'td:sub', key: 'social' }]],
    timeline_love_05: [null, [{ custom: 'td:compat', rel: 'lover' }]],
    timeline_love_08: [null, [{ custom: 'td:sub', key: 'marriage' }]],
    timeline_love_10: ['가족운 흐름', [{ custom: 'td:sub', key: 'family' }]],
    timeline_love_11: [null, [{ custom: 'td:sub', key: 'child' }]],
    timeline_love_13: ['저장한 사람들과의 궁합', [{ custom: 'td:compatRank', rel: 'lover' }]],
    timeline_remedy_04: ['나를 회복시키는 방향과 집', [{ custom: 'td:dirs', kind: 'home' }, { custom: 'td:house' }]],
    timeline_remedy_05: ['행운의 지역과 명당', [{ custom: 'td:regions' }, { custom: 'td:wish', wish: 'general' }]],
  };
  // reading-feature.js SPEC 에 조각을 더한다(기존 조각 뒤에). 스위치가 꺼져 있으면 render 가 null 이라 아무것도 붙지 않는다.
  function attach() {
    var RF = R.ReadingFeature; if (!RF || !RF.SPEC) return false;
    Object.keys(PLAN).forEach(function (id) { var pl = PLAN[id], sp = RF.SPEC[id]; if (sp) { if (!sp.__td) { sp.parts = sp.parts.concat(pl[1]); sp.__td = 1; } } else RF.SPEC[id] = { title: pl[0] || '심화 풀이', parts: pl[1].slice(), __td: 1 }; });
    return true;
  }
  var last = {};
  function render(part, H, id) { if (!on || !ready || !KINDS[part.custom]) return null; last[id] = H; try { return KINDS[part.custom](H, part, id); } catch (e) { return null; } }
  function has(kind) { return !!KINDS[kind]; }

  // ── 궁합 입력·상대 바꾸기: 블록만 다시 그린다 ──
  function rerender(id) {
    var H = last[id], box0 = DOC && DOC.querySelector('[data-reading-feature="' + id + '"]'); if (!H || !box0 || !R.ReadingFeature) return;
    var pl = PLAN[id]; if (!pl) return;
    var html = pl[1].map(function (p) { return render(p, H, id); }).filter(Boolean);
    var blocks = box0.querySelectorAll('.td-blk'), parent = blocks.length ? blocks[0].parentNode : box0;
    Array.prototype.forEach.call(blocks, function (b) { b.parentNode.removeChild(b); });
    var tmp = DOC.createElement('div'); tmp.innerHTML = html.join(''); while (tmp.firstChild) parent.appendChild(tmp.firstChild);
  }
  if (DOC) {
    DOC.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-td-cp]'); if (!b) return; var a = b.getAttribute('data-td-cp').split(':'); cpSel[a[0]] = +a[1]; rerender(a[0]); });
    DOC.addEventListener('click', function (e) {   // 저장한 사람 지우기(×)
      var b = e.target.closest && e.target.closest('[data-td-cpdel]'); if (!b) return; e.preventDefault();
      var a = b.getAttribute('data-td-cpdel').split(':'), i = +a[1]; delPartner(i);
      if ((cpSel[a[0]] || 0) >= i && cpSel[a[0]] > 0) cpSel[a[0]]--; rerender(a[0]);
    });
    var leapSync = function (e) { var f = e.target.closest && e.target.closest('[data-td-cpf]'); if (f) syncLeap(f); };
    DOC.addEventListener('input', leapSync); DOC.addEventListener('change', leapSync);
    DOC.addEventListener('submit', function (e) {
      var f = e.target.closest && e.target.closest('[data-td-cpf]'); if (!f) return; e.preventDefault();
      var id = f.getAttribute('data-td-cpf'), rel = f.getAttribute('data-rel') || 'lover', v = function (n) { return String((f.elements[n] || {}).value || '').trim(); }, err = f.querySelector('.td-err');
      var num = function (s, a, b) { var x = Number(s); return s !== '' && Number.isInteger(x) && x >= a && x <= b ? x : NaN; };
      var maxY = new Date().getFullYear(), y = num(v('year'), 1900, maxY), m = num(v('month'), 1, 12), d = num(v('day'), 1, 31), hh = v('hour') === '' ? null : num(v('hour'), 0, 23), mm = hh === null || v('minute') === '' ? 0 : num(v('minute'), 0, 59);
      if (isNaN(y) || isNaN(m) || isNaN(d) || (hh !== null && isNaN(hh)) || isNaN(mm)) { if (err) { err.hidden = false; err.textContent = '년(1900~' + maxY + ')·월·일을 숫자로, 시는 0~23·분은 0~59로 넣어 주세요.'; } return; }
      var cal = v('calendar') === 'lunar' ? 'lunar' : 'solar', lm = cal === 'lunar' ? leapMonthOf(y) : 0, leap = lm > 0 && m === lm && !!(f.elements.leap && f.elements.leap.checked);
      if (cal === 'solar' && d > new Date(Date.UTC(y, m, 0)).getUTCDate()) { if (err) { err.hidden = false; err.textContent = '없는 날짜예요. 생년월일을 다시 확인해 주세요.'; } return; }
      var rec = { name: v('name').slice(0, 20), gender: v('gender') === 'M' ? 'M' : 'F', calendar: cal, leap: leap, year: y, month: m, day: d, hour: hh === null ? 12 : hh, minute: hh === null ? 0 : mm, hourUnknown: hh === null, city: '서울', lon: 126.98, rel: rel };
      var H = last[id]; if (H && !evalPair(H, rec, rel)) { if (err) { err.hidden = false; err.textContent = '이 날짜로는 계산할 수 없어요. 날짜를 확인해 주세요.'; } return; }
      if (savePartner(rec) === 'full') { if (err) { err.hidden = false; err.textContent = '저장할 수 있는 사람은 ' + PR_CAP + '명까지예요. 위 목록에서 × 로 한 명을 지운 뒤 다시 넣어 주세요.'; } return; }
      cpSel.gender = rec.gender; cpSel[id] = 0; rerender(id);
    });
    var st = DOC.createElement('style');
    st.textContent = '.dp-bar.td-star .dp-bl{color:#5cc98f;font-weight:800}.dp-bar.td-star>b{color:#5cc98f}.td-top{list-style:none;padding:0;margin:8px 0 12px}.td-top li::before{content:none!important}.td-topc{margin:0 0 10px;padding:12px 14px;border:1px solid rgba(255,255,255,.1);border-radius:12px;background:rgba(255,255,255,.025)}.td-topc.is-top{border-color:rgba(92,201,143,.6);background:rgba(92,201,143,.07)}.td-toph{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;margin-bottom:4px}.td-rk{display:inline-block;padding:0 8px;border-radius:99px;background:rgba(255,255,255,.1);font-size:.78rem}.td-topc.is-top .td-rk{background:#5cc98f;color:#0b1a12}.td-topc.is-top .td-when{color:#5cc98f;font-size:1.06rem}.td-say{margin:4px 0;line-height:1.7}.td-do{margin:6px 0 0;padding:7px 10px;border-radius:9px;background:rgba(143,224,191,.07);font-size:.88rem;line-height:1.65}.td-do b{color:#8FE0BF}.td-warnbox{margin:10px 0;padding:12px 14px;border-left:3px solid #ea6b5f;border-radius:10px;background:rgba(234,107,95,.08)}.td-warnbox .td-wh{margin:0 0 4px}.td-warnbox .td-wh>b{color:#ea6b5f;font-weight:800}.td-warnbox .td-wh~.td-wh{margin-top:10px}.td-elleg{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:center;margin:6px 0 8px;font-size:.78rem}.td-elleg span{display:inline-flex;align-items:center;gap:4px}.td-elleg i{width:10px;height:10px;border-radius:3px;display:inline-block}.td-elleg small{flex-basis:100%;font-size:.72rem;opacity:.75}.td-blk .td-h{margin:14px 0 6px;font-size:.95rem}.td-ol{margin:6px 0 0;padding-left:1.1em}.td-ol li{margin:8px 0;line-height:1.6}.td-ol li.td-top b{color:#D5B97F}.td-chip{display:inline-block;font-size:.7rem;color:#fff;border-radius:999px;padding:1px 8px;vertical-align:1px}.td-sc{font-size:.8rem;opacity:.8}.td-mut{opacity:.7;font-size:.82rem}.td-note{margin:10px 0 0;font-size:.88rem;line-height:1.6}.td-warn{color:#E79A88}.td-foot{margin:10px 0 0;font-size:.74rem;opacity:.6;line-height:1.5}.td-axes{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr))}.td-axis{border:1px solid rgba(255,255,255,.12);border-radius:10px;padding:8px 10px}.td-axis small{display:block;opacity:.7}.td-axis b{display:block;margin:2px 0}.td-cph{display:flex;align-items:baseline;gap:6px;margin:6px 0}.td-cps{font-size:2.2rem;color:#D5B97F}.td-cpt{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 8px}.td-btn{display:inline-block;border:1px solid rgba(213,185,127,.6);background:transparent;color:inherit;border-radius:999px;padding:5px 12px;font:inherit;font-size:.85rem;cursor:pointer;text-decoration:none}.td-btn.on{background:#D5B97F;color:#1b1b1b}.td-cpf{margin-top:8px}.td-cpr{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.td-cpr input,.td-cpr select{flex:1 1 70px;min-width:0;padding:7px 9px;border-radius:8px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06);color:inherit;font:inherit;font-size:.88rem}.td-err{color:#E79A88;font-size:.82rem}.td-fix{color:#8FD3A8;font-weight:600}.td-axis p{margin:4px 0;font-size:.86rem;line-height:1.55}.td-more{margin-top:10px}.td-more summary{cursor:pointer;font-size:.85rem;opacity:.85}.td-chipx{display:inline-flex;align-items:center;gap:2px}.td-x{border:0;background:transparent;color:inherit;opacity:.6;font:inherit;font-size:1rem;cursor:pointer;padding:2px 6px;min-width:28px;min-height:28px}.td-x:hover{opacity:1}.td-leap{display:inline-flex;align-items:center;gap:4px;font-size:.85rem}.td-leap[hidden]{display:none}' +
      '.td-rc{list-style:none;margin:8px 0 10px;padding:0}.td-rc>li::before{content:none!important}.td-rci{margin:0 0 10px;padding:12px 14px;border:1px solid rgba(255,255,255,.1);border-radius:12px;background:rgba(255,255,255,.025)}.td-rci.is-top{border-color:rgba(92,201,143,.6);background:rgba(92,201,143,.07)}.td-rci.is-warn{border-color:rgba(234,107,95,.55);background:rgba(234,107,95,.06)}.td-rch{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px}.td-rcb{display:inline-block;padding:1px 9px;border-radius:99px;background:rgba(255,255,255,.1);font-size:.78rem}.td-rci.is-top .td-rcb{background:#5cc98f;color:#0b1a12}.td-rci.is-warn .td-rcb{background:#ea6b5f;color:#1a0f0d}.td-rcn{font-size:1.04rem}.td-rci.is-top .td-rcn{color:#5cc98f;font-size:1.1rem}.td-rcs{margin-left:auto;font-size:.8rem;opacity:.85}.td-rci.is-top .td-rcs b{color:#5cc98f}.td-rct{display:flex;flex-wrap:wrap;gap:4px;margin:6px 0 2px}.td-rct span{padding:1px 8px;border-radius:99px;font-size:.76rem;background:rgba(255,255,255,.07);opacity:.9}.td-rct span.is-good{background:rgba(92,201,143,.18);color:#7fe0ab}.td-rct span.is-bad{background:rgba(234,107,95,.18);color:#ff8f84}.td-rcp{margin:6px 0 0;font-size:.92rem;line-height:1.65}.td-rcm{margin:4px 0 0;font-size:.82rem;opacity:.75;line-height:1.55}.dp-bar.td-g-good>b{color:#5cc98f;font-weight:800}.dp-bar.td-g-care>b{color:#ea6b5f;font-weight:800}.td-rci.is-warn2{border-color:rgba(234,107,95,.35)}.td-rci.is-warn2 .td-rcb{background:#ea6b5f;color:#1a0f0d}.td-rcp b{color:#ff8f84}.td-h-warn{color:#ff8f84}.td-axl{font-size:1.05rem;color:#7fe0ab;margin:2px 0 6px!important}.td-axe{margin:6px 0 0;font-size:.86rem;line-height:1.55}.td-axe span{display:inline-block;margin-right:6px;padding:0 8px;border-radius:99px;background:rgba(255,255,255,.08);font-size:.74rem}';
    DOC.head.appendChild(st);
  }

  R.TopicDeep = { render: render, incomeRows: incomeRows, has: has, attach: attach, init: init, PLAN: PLAN, get SIG_CUTS() { return LG().SIG_CUTS; }, sig: sig, get rev() { return rev; }, get ready() { return on && ready; },
    // 테스트용: 스위치·의존 모듈을 직접 주입한다(브라우저에서는 init 이 한다)
    _force: function (v, wishSpots) { on = !!v; ready = !!v; spots = wishSpots || spots; rev++; } };
  attach();
  init();
  if (typeof module !== 'undefined' && module.exports) module.exports = R.TopicDeep;
})(typeof window !== 'undefined' ? window : globalThis);
