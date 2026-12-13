/* 주제별 장소·시기 장 (2026-12-13) — 상세풀이 각 주제 끝에 '이 소원에 맞는 명당·때'와 '이 목적에 맞는 사는 곳(직장터·사업장)·옮길 때' 2장씩.
   종합풀이: s1 나에게 맞는 소원성취 명당과 때 · s2 내 사주에 맞는 사는 곳과 옮길 때
   인연운:   l1 인연이 열리는 명당과 때       · l2 결혼해 가족과 잘 사는 동네와 옮길 때
   커리어:   c1 취업·이직 소원 명당과 때       · c2 일이 풀리는 직장터·사는 곳
   재물운:   w1 재물 소원 명당과 때           · w2 사업장·가게 자리 고르기
   · 사주 쪽 /wish-saju.js(소원별 필요 기운: 용신·희신·통관·조후 구분), 시기 /wish-timing.js(대운→세운→월운→일진),
     장소 풍수 /place-fengshui.js(산세·수세·좌향·현공), 명당 순위 /wish-spots.js, 거주지 /region-*.js·/place-timing.js 를 읽기만 한다. 엔진·DB 문안·점수 새로 만들지 않음.
   · 명당은 관리자가 출처와 함께 등록·게시한 곳(/api/wish-spots)만. 방향은 국토 중심(대전 근처) 기준(상세풀이엔 현재 거주지 입력이 없음).
   · 공개 스위치: /api/luck-flags placeChapters(기본 꺼짐). 로컬은 ?mantraFlags=placeChapters. 검사: tests/place-chapters-sim.cjs */
(function (root) {
  'use strict';
  var R = root.ReportV2 = root.ReportV2 || {};
  var VERSION = 'place-chapters-20261213';
  var EK = ['목', '화', '토', '금', '수'];
  var SPEC = [
    { id: 'timeline_self_p1', topic: 'self', kind: 'spot', wish: 'general', title: '나에게 맞는 소원성취 명당과 가기 좋은 때' },
    { id: 'timeline_self_p2', topic: 'self', kind: 'home', wish: 'general', title: '내 사주에 맞는 사는 곳과 옮기기 좋은 때' },
    { id: 'timeline_love_p1', topic: 'love', kind: 'spot', wish: 'love', title: '인연이 열리는 명당과 가기 좋은 때' },
    { id: 'timeline_love_p2', topic: 'love', kind: 'home', wish: 'family', title: '결혼해 가족과 잘 사는 동네와 옮기기 좋은 때' },
    { id: 'timeline_career_p1', topic: 'career', kind: 'spot', wish: 'job', title: '취업·이직 소원 명당과 가기 좋은 때' },
    { id: 'timeline_career_p2', topic: 'career', kind: 'home', wish: 'career', title: '일이 풀리는 직장터·사는 곳' },
    { id: 'timeline_wealth_p1', topic: 'wealth', kind: 'spot', wish: 'wealth', title: '재물 소원 명당과 가기 좋은 때' },
    { id: 'timeline_wealth_p2', topic: 'wealth', kind: 'home', wish: 'business', title: '사업장·가게 자리 고르기' }
  ];
  var IDS = SPEC.map(function (s) { return s.id; }), TITLES = {}; SPEC.forEach(function (s) { TITLES[s.id] = s.title; });
  var HOME_WORD = { general: '사는 곳', family: '가족과 살 동네', career: '직장터와 사는 곳', business: '사업장·가게 자리' };
  var BANNED = /반드시|무조건|확실히|틀림없|100%|보장합니다|예언|절대|운이 트입니다|운이 열립니다|망합니다|소원이 이루어집니다|부자가 됩니다/;
  var NOTE = '전통 명리(용신·희신·조후·십성)와 풍수(방위오행·형세·현공) 이론에 기댄 참고 정보예요. 장소에 가거나 옮긴다고 결과가 정해지지 않고, 실제 선택은 생활 조건(거리·비용·안전·가족 사정)을 먼저 보세요.';
  var bat = function (w) { var t = String(w).replace(/\([^()]*\)\s*$/, '').replace(/[^가-힣]+$/, ''), c = t.charCodeAt(t.length - 1) - 0xAC00; return c >= 0 && c <= 11171 && c % 28 !== 0; };
  var J = { 이: function (w) { return w + (bat(w) ? '이' : '가'); }, 은: function (w) { return w + (bat(w) ? '은' : '는'); }, 을: function (w) { return w + (bat(w) ? '을' : '를'); }, 로: function (w) { var t = String(w), c = t.charCodeAt(t.length - 1) - 0xAC00; return w + (c >= 0 && c <= 11171 && c % 28 !== 0 && c % 28 !== 8 ? '으로' : '로'); } };
  // 공용 모듈 문장(합니다체)을 이 장 말투(해요체)로
  function yo(t) { return String(t).replace(/([가-힣A-Za-z0-9)]+)입니다\./g, function (m, w) { return w + (bat(w) ? '이에요.' : '예요.'); }).replace(/봅니다\./g, '봐요.').replace(/있습니다\./g, '있어요.').replace(/없습니다\./g, '없어요.').replace(/됩니다\./g, '돼요.').replace(/줍니다\./g, '줘요.').replace(/키웁니다\./g, '키워요.').replace(/만듭니다\./g, '만들어요.').replace(/보탭니다\./g, '보태요.').replace(/세웁니다\./g, '세워요.').replace(/둡니다\./g, '둬요.').replace(/합니다\./g, '해요.').replace(/\.\./g, '.'); }
  function rows(core) { return Object.keys(core).filter(function (k) { return core[k]; }).map(function (k) { return { role: k, text: core[k] }; }); }
  function para(a) { return a.filter(Boolean).map(function (t) { return String(t).replace(/[ \t]+/g, ' ').trim(); }).join('\n\n'); }
  function chapter(sp, core, vd) {
    Object.keys(core).forEach(function (k) { core[k] = yo(core[k]); });
    return { id: sp.id, base: sp.id, title: sp.title, kind: 'life', editorialTopicId: sp.topic, editorialContractId: sp.id, aiEnabled: false, readingSupplementary: true, readingDeferred: false,
      readingProvider: 'local-engine-luck', placeChapter: true, readingCore: core, readingParagraphs: rows(core), readingVisualData: vd, scenes: R.ReadingFlow ? R.ReadingFlow.scenes(core, sp.id) : [] };
  }
  var BASE = function () { var RG = root.MantraRegion; return { id: 'nation', name: '국토 중심(대전 근처)', lat: RG.REF.lat, lon: RG.REF.lon }; };
  function kst(ms) { var t = new Date(ms + 9 * 3600e3); return [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()]; }
  function ctx(M, ch, name, now) {
    now = now || Date.now();
    return { M: M, ch: ch, now: now, ymd: kst(now), nm: String(name || '').trim().replace(/님$/, '') };
  }
  function who(C) { return C.nm ? C.nm + '님' : '당신'; }
  // 소원에 필요한 기운(사주 쪽) — 용신·희신·통관과 조후를 나눠 말한다
  function needText(C, an) {
    var main = an.needs.filter(function (n) { return !(n.kinds.length === 1 && n.kinds[0] === '조후'); }), jo = an.needs.filter(function (n) { return n.kinds.indexOf('조후') >= 0; });
    var t = [who(C) + '의 ‘' + an.wish.name + '’ 소원에 먼저 채울 기운은 ' + main.map(function (n) { return n.elK + '(' + n.kinds.filter(function (k) { return k !== '조후'; }).map(function (k) { return k === '보강' ? '직접 채움' : k; }).join('·') + ')'; }).join(', ') + '이에요.'];
    if (main[0] && main[0].why[0]) t.push(main[0].why[0]);
    if (jo.length) t.push('차고 더움·마르고 습함을 맞추는 조후는 따로 봐요: ' + jo.map(function (n) { return n.why[n.kinds.indexOf('조후')] || n.why[0]; }).join(' '));
    if (an.avoid.length) t.push((an.wish.id === 'general' ? '이 사주에는 ' : '이 소원에는 ') + an.avoid.map(function (a) { return a.elK + '(' + a.role + ')'; }).join('·') + ' 기운을 더하지 않는 쪽이 좋아요. 그래서 모자란 기운을 다 채우는 방식이 아니라, 이 사주에서 도움이 되는 역할(용신·희신·통관)만 골랐어요.');
    if (an.structures && an.structures.length) t.push('이 소원과 이어지는 흐름은 ' + an.wish.flow + '인데, 지금 원국에서는 ' + an.structures.map(function (q) { return q.name + ' ' + (q.statusK || q.status); }).join(', ') + '이에요.');
    return t;
  }
  function planOf(C, an) { try { return root.MantraWishTiming.plan(C.M, C.ch, an, { now: C.now, ymd: C.ymd }); } catch (e) { return null; } }
  function timeText(p) {
    if (!p) return [];
    return [String(p.head).replace(/\.+$/, '') + '.', '좋은 달: ' + (p.bestMonths.length ? p.bestMonths.map(function (m) { return m.label; }).join(' · ') : '앞으로 열두 달 안에는 뚜렷이 좋은 달이 없어요. 서두르기보다 준비하는 해로 써요.'),
      '좋은 날: ' + (p.bestDays.length ? p.bestDays.map(function (d) { return d.label; }).join(' · ') : '앞으로 두 달 안에는 뚜렷이 좋은 날이 없어요.')];
  }
  // 올해 방위 금기(삼살·오황) — 공간 엔진 그대로
  function yearTaboo(C) {
    var F = root.MantraFengshui; if (!F) return null;
    try { var Y = F.lichunYear(C.ymd[0], C.ymd[1], C.ymd[2]), o = F.overlay(null, Y, null), five = (o.cells.filter(function (c) { return c.yearStar === 5; })[0] || {}).dir; return { Y: Y, samsal: o.samsal && o.samsal.dir, five: five }; } catch (e) { return null; }
  }
  // ── 명당 장 ──
  function spotCh(C, sp, spots) {
    var WS = root.MantraWishSpots, an = root.MantraWishSaju.analyze(C.M, C.ch, sp.wish), base = BASE(), plan = planOf(C, an);
    var r = WS.rank(C.M, C.ch, spots, base, sp.wish, {}), top = r.items.filter(function (x) { return x.score >= 55; }).slice(0, 3), more = r.items.filter(function (x) { return x.score >= 55; }).slice(3, 6);
    var tb = yearTaboo(C);
    var one = function (x, i) {
      var v = WS.visitWindows(base, x, plan, 2), pf = x.fengshui;
      var bits = [(i + 1) + '. ' + x.name + ' (' + x.typeName + ' · ' + x.direction + '쪽 ' + x.element + ' 기운)'];
      bits.push(x.reasons[1].replace(/^소원 ‘[^’]+’: /, ''));
      if (pf && pf.mountain) bits.push('봉우리가 ' + pf.mountain.label + '라 ' + pf.mountain.elK + ' 기운을 띤 곳으로 봐요.');
      if (pf && pf.form.length) bits.push('터: ' + pf.form.filter(function (f) { return f.good; }).map(function (f) { return f.label; }).join('·') + '.');
      if (pf && pf.water.length) bits.push('물: ' + pf.water.map(function (w) { return w.label; }).join('·') + '.');
      var lore = (spots.filter(function (s) { return s.id === x.id; })[0] || {}).lore; if (lore) bits.push(lore + (/[.]$/.test(lore) ? '' : '.'));
      bits.push(v.length ? '이곳 가기 좋은 날: ' + v.map(function (q) { return q.label; }).join(' · ') : '앞으로 두 달 안에는 이곳 방향과 맞는 날이 드물어요. 아래 좋은 달에 맞춰 보세요.');
      return bits.join(' ');
    };
    if (!top.length) return null;
    var core = {
      reality: para(needText(C, an)),
      strength: para(['이 소원에 맞춰 고른 명당이에요(관리자가 출처를 확인해 등록한 곳 가운데, 사주 맞춤·장소 풍수·현공 시간 요소를 합친 순서).'].concat(top.map(one))),
      reinforce: more.length ? para(['함께 볼 만한 곳: ' + more.map(function (x) { return x.name + '(' + x.direction + '쪽 · ' + x.typeName + ')'; }).join(', ') + '.']) : '',
      practice: para(['언제 가면 좋을까요? 내 운의 흐름(대운→올해→달→날)에서 이 소원에 맞는 때를 골랐어요.'].concat(timeText(plan))),
      risk: para([(plan && plan.avoidMonths.length ? '미루면 좋은 달: ' + plan.avoidMonths.slice(0, 4).join(' · ') + '. 이 달에는 큰 결심보다 준비를 해 두세요.' : ''),
        tb ? tb.Y + '년(입춘 기준)에는 ' + (tb.five ? tb.five + '쪽에 오황' : '') + (tb.samsal ? (tb.five ? ', ' : '') + tb.samsal + '쪽에 삼살' : '') + '이 들어요. 전통 풍수에서는 이 방향 먼 길을 조심하라고 봐요.' + (function () { var hit = top.filter(function (x) { return x.direction === tb.five || x.direction === tb.samsal; }); return hit.length ? ' 위 명당 가운데 ' + hit.map(function (x) { return x.name; }).join('·') + ' 쪽이 이 방향이라, 가기 좋은 날도 다음 해 입춘(2월 4일 무렵) 뒤로 골랐어요.' : ''; })() : '']),
      why: para(['방향은 ' + base.name + '에서 본 방위예요(상세풀이에는 사는 곳 입력이 없어 국토 중심을 기준으로 했어요. 만세력 ‘나의 운명 지도’에서 사는 곳을 고르면 내 집 기준으로 다시 볼 수 있어요).',
        '점수 구성: 방위 적합 · 소원에 필요한 기운과의 맞춤 · 장소 기운(산 모양·물) · 형세 · 분야 · 현공(지금 9운과 그해 방위 별) · 거리. 좌향은 출처가 확인된 곳만 썼고, 현공 운반은 좌향과 지은 해가 모두 확인된 곳만 계산했어요.', NOTE])
    };
    return chapter(sp, core, { wish: sp.wish, top: top.map(function (x) { return { id: x.id, name: x.name, score: x.score }; }) });
  }
  // ── 사는 곳·직장터·사업장 장 ──
  function homeCh(C, sp, spots) {
    var WS = root.MantraWishSpots, RG = root.MantraRegion, M = C.M, ch = C.ch, an = root.MantraWishSaju.analyze(M, ch, sp.wish), base = BASE();
    var rolesE = ch.yongAll.eokbu.roles, jo = ch.yongAll.johu, rolesJ = jo && jo.applicable !== false && jo.roles ? jo.roles : null, adv = M.methodAdvice ? M.methodAdvice(ch) : { verdict: '억부' };
    var mode = !rolesJ ? 'eokbu' : adv.verdict === '병행' ? 'both' : adv.verdict === '조후' ? 'johu' : 'eokbu';
    var sg = RG.suggestBasis(base, rolesE, rolesJ, mode); if (!sg) return null;
    var cands = sg.groups.filter(function (g) { return !g.collapsed; }).reduce(function (a, g) { return a.concat(g.list); }, []);
    var rk = WS.rankCandidates(M, ch, cands, { noDist: true, spots: spots, wish: sp.wish === 'general' ? null : sp.wish }), top = rk.items.slice(0, 5);
    if (!top.length) return null;
    var PT = root.MantraPlaceTiming, F = root.MantraFengshui, ptb = PT && F ? PT.moveBase(M, ch, F, C.ymd, C.now) : null, mv = ptb ? PT.moveFor(ptb, '-', C.ymd) : null, tb = yearTaboo(C), word = HOME_WORD[sp.wish] || '사는 곳';
    var one = function (x, i) {
      var b = [(i + 1) + '. ' + x.name + ' (' + x.direction + '쪽 ' + x.element + ' 기운)'];
      if (x.land && !x.land.none) b.push(x.land.text.replace(/^땅 기운: /, '땅: '));
      if (x.form && x.form.plus && x.form.plus.length) b.push('형세: ' + x.form.plus.join('·') + '.');
      if (x.form && x.form.lore) b.push(x.form.lore + (/[.]$/.test(x.form.lore) ? '' : '.'));
      if (x.climate && x.climate.score != null) b.push(x.climate.text.replace(/^기후: /, '기후: '));
      return b.join(' ');
    };
    var useTip = { general: '집은 오래 머무는 곳이라 방향보다 생활 조건이 먼저예요. 위 지역 안에서 출퇴근·학교·병원 거리를 먼저 맞추고, 그다음 뒤가 받쳐 주고 앞이 트인 자리(배산·트임)를 고르세요.',
      family: '가족이 함께 사는 집은 한 사람 사주만으로 정하지 않아요. 배우자·아이의 생활 동선과 학교를 먼저 맞추고, 그 안에서 위 지역·방향을 참고하세요. 두 사람 사주를 함께 보려면 궁합 장의 기운 방향을 같이 보세요.',
      career: '직장터는 고를 수 없을 때가 많아요. 고를 수 있을 땐 위 지역·방향의 회사나 근무지를 먼저 보고, 고를 수 없다면 출퇴근 길과 앉는 자리를 이 방향 쪽으로 두는 정도로 참고하세요.',
      business: '가게·사무실은 유동 인구·임대료·업종 상권이 먼저예요. 그 조건을 맞춘 후보가 여럿일 때 위 지역·방향과 터(뒤가 받쳐 주고 앞이 트인 자리, 물길 가까운 곳)를 참고해 고르세요.' }[sp.wish];
    var core = {
      reality: para(sp.wish === 'general' ? ['오래 머무는 곳은 이 사주의 용신·희신 방향을 먼저 봐요. 여기에 땅 기운(바다·강·산·들), 고을 형세(큰 산줄기·두 물이 만나는 곳·옛 기록), 기후(사주의 차고 더움과 맞는지)를 더해 순위를 매겼어요.'].concat(needText(C, an).slice(2)) : needText(C, an).concat(['그래서 ' + word + '는 이 기운이 실리는 방향과 땅을 먼저 골랐어요.'])),
      strength: para([word + ' 후보 순위예요(' + (sg.mode === 'both' ? '억부·조후 두 기준이 모두 맞는 방향' : sg.mode === 'johu' ? '조후 기준으로 맞는 방향' : '억부 기준으로 맞는 방향') + ' 안에서).'].concat(top.map(one))),
      reinforce: para([useTip]),
      practice: para(mv ? ['옮기기 좋은 때: 좋은 달 ' + (mv.monthsText.length ? mv.monthsText.slice(0, 4).join(' · ') : '앞으로 열두 달 안에는 뚜렷이 좋은 달이 없어요') + '.', '좋은 날(이사·입주 택일): ' + (mv.daysText.length ? mv.daysText.slice(0, 4).join(' · ') : '앞으로 넉 달 안에는 고를 만한 날이 없어요') + '.'] : []),
      risk: para([tb ? tb.Y + '년에는 지금 사는 곳에서 ' + (tb.samsal ? tb.samsal + '쪽(삼살)' : '') + (tb.five ? (tb.samsal ? '과 ' : '') + tb.five + '쪽(오황)' : '') + '으로 옮기는 걸 전통적으로 피해요. 위 후보가 내 집에서 그쪽이면 이듬해로 미루거나, 만세력 ‘나의 운명 지도’에서 내 집 기준 이사 시기를 확인하세요.' : '',
        an.avoid.length ? an.avoid.map(function (a) { return a.elK; }).join('·') + ' 기운이 센 방향·땅은 이 목적에는 더하지 않는 편이에요.' : '']),
      why: para(['방향은 ' + base.name + '에서 본 방위라, 실제로는 지금 사는 곳에서 본 방향이 달라질 수 있어요. 기후는 기상청 1991~2020 평년값, 고을 형세는 산림청·한국민족문화대백과·지역문화대전 등 출처 문장을 확인한 것만 썼어요.', NOTE])
    };
    return chapter(sp, core, { wish: sp.wish, top: top.map(function (x) { return { id: x.id, name: x.name, score: x.score }; }) });
  }
  function buildAll(M, ch, name, now, spots) {
    var C = ctx(M, ch, name, now), out = {};
    if (!root.MantraWishSaju || !root.MantraWishSpots || !root.MantraRegion) return out;
    SPEC.forEach(function (sp) {
      try { var c = sp.kind === 'spot' ? (spots && spots.length ? spotCh(C, sp, spots) : null) : homeCh(C, sp, spots || []); if (c) out[sp.id] = c; } catch (e) { if (root.console) root.console.warn('place-chapters ' + sp.id, e); }
    });
    return out;
  }
  function contract(c) { return c && (c.editorialContractId || c.id) || ''; }
  // 각 주제의 마지막 장 뒤(종합풀이는 '개운'(timeline_self_37) 뒤가 있으면 그 뒤)에 끼운다
  function add(rep, sd, name, M, ch) {
    if (!rep || !rep.chapters || !M || !ch) return rep;
    if (rep.chapters.some(function (c) { return c.placeChapter; })) return rep;
    var made = buildAll(M, ch, name, null, spotsData), list = rep.chapters.slice();
    ['self', 'love', 'career', 'wealth'].forEach(function (topic) {
      var ids = SPEC.filter(function (s) { return s.topic === topic && made[s.id]; }).map(function (s) { return s.id; }); if (!ids.length) return;
      var i = topic === 'self' ? list.findIndex(function (c) { return contract(c) === 'timeline_self_37'; }) : -1;
      if (i < 0) for (var k = list.length - 1; k >= 0; k--) if (list[k].editorialTopicId === topic && !list[k].loveCompat) { i = k; break; }
      if (i < 0) return;
      var prev = list[i].id, at = i + 1;
      ids.forEach(function (id) { var c = made[id]; c.act = list[i].act; c.placeAfter = prev; prev = c.id; list.splice(at++, 0, c); });
    });
    list.forEach(function (c, j) { c.no = j + 1; });
    return Object.assign({}, rep, { chapters: list });
  }
  function localFlag() {
    try { var f = root.MANTRA_FLAGS; if (f && f.placeChapters === true) return true; var h = root.location && root.location.hostname || '';
      if (/^(localhost|127\.0\.0\.1)$/.test(h) || /^[a-z0-9][a-z0-9-]*\.mantramanse\.pages\.dev$/i.test(h)) return /[?&]mantraFlags=[A-Za-z,]*\bplaceChapters\b/.test(root.location.search || ''); } catch (e) { }
    return false;
  }
  // 필요한 공용 모듈(만세력과 같은 파일)을 순서대로 싣고, 게시된 명당 목록을 받는다
  var DEPS = ['/region-gu-data.js', '/region-data.js', '/region-reading-data.js', '/region-reading.js', '/region-terrain-data.js?v=20261213b', '/region-climate-data.js?v=20261213', '/fengshui-data.js', '/fengshui-engine.js', '/ten-god-roles.js?v=20261210-pct',
    '/wish-spots.js?v=20261213-place', '/place-timing.js?v=20261213', '/wish-saju.js?v=20261213-place', '/wish-timing.js?v=20261213', '/place-fengshui.js?v=20261213'];
  var HAS = { '/region-gu-data.js': 'MantraRegionGu', '/region-data.js': 'MantraRegion', '/region-reading.js': 'MantraRegionReading', '/fengshui-engine.js': 'MantraFengshui', '/ten-god-roles.js': 'MantraTenGodRoles' };
  var spotsData = null, depP = null;
  function loadDeps() {
    if (depP) return depP; var DOC = root.document; if (!DOC) return (depP = Promise.resolve());
    depP = DEPS.reduce(function (p, src) { return p.then(function () { var g = HAS[src.split('?')[0]]; if (g && root[g]) return; return new Promise(function (ok) { var s = DOC.createElement('script'); s.src = src; s.async = false; s.onload = s.onerror = function () { ok(); }; DOC.head.appendChild(s); }); }); }, Promise.resolve());
    var sp = root.fetch ? root.fetch('/api/wish-spots').then(function (r) { return r.ok ? r.json() : null; }).then(function (d) { spotsData = d && d.enabled !== false && Array.isArray(d.spots) ? d.spots : null; }).catch(function () { }) : Promise.resolve();
    return (depP = Promise.all([depP, sp]));
  }
  var readyP = null;
  function ready() {
    if (readyP) return readyP;
    var flagP = localFlag() ? Promise.resolve(true) : !root.fetch ? Promise.resolve(false) : Promise.resolve(root.MantraLastGood ? root.MantraLastGood.json('/api/luck-flags', 5000, function (d) { return !!(d && typeof d === 'object' && Number.isInteger(d.version)); }) : root.fetch('/api/luck-flags', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; })).then(function (d) { return d === true || !!(d && d.placeChapters === true); }).catch(function () { return false; });
    return (readyP = flagP.then(function (on) { return on ? loadDeps().then(function () { return true; }) : false; }));
  }
  function readyWithin(ms) { return Promise.race([ready(), new Promise(function (ok) { setTimeout(function () { ok(false); }, ms || 4000); })]); }
  if (root.document && root.fetch) { try { ready(); } catch (e) { } }
  R.PlaceChapters = { VERSION: VERSION, SPEC: SPEC, IDS: IDS, TITLES: TITLES, BANNED: BANNED, NOTE: NOTE, buildAll: buildAll, add: add, ready: ready, readyWithin: readyWithin, localFlag: localFlag, _setSpots: function (s) { spotsData = s; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = R.PlaceChapters;
})(typeof window !== 'undefined' ? window : globalThis);
