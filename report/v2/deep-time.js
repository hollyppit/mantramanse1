/* 깊이 풀이 3 — 대운·세운·월운(제목·그래프·기회/방어 후보) · 개운법의 명리 근거 · 명소 추천, 그리고 챕터 끼워 넣기(augment).
   시간 값은 전부 엔진(daeun.list · seunRange · wolun)이 계산한 것을 읽기만 한다. 제목·설명은 십성·계절·변동성 신호를 쉬운 말로 옮긴 것이다. */
(function (root) {
  var R = root.ReportV2 = root.ReportV2 || {}, D = R.Deep; if (!D) return;
  var S = D.SECTIONS, esc = D.esc, scene = D.scene, sec = D.sec, cap = D.cap, bar = D.bar, chip = D.chip, nz = D.nz, who = D.who, clamp = D.clamp, SEA = D.SEA, EL_HJ = D.EL_HJ;
  var OPEN = { opportunity: 1, expansion: 1, harvest: 1 };
  // 2026-12-05 쉬운 풀이: 본문은 용어 없이 '이 사람에게 무슨 뜻인지'로 쓰고, 용어·간지·계산 값은 basis(명리 근거 보기) 안에만 둔다.
  var basis = D.basis || function (h) { return h ? '<details class="reading-why-fold dp-basis"><summary>명리 근거 보기</summary>' + h + '</details>' : ''; };
  var PT = root.MantraPlainTerms || {};
  var ELN = { 목: '나무', 화: '불', 토: '흙', 금: '쇠', 수: '물' };
  var TG_TAG = { 비견: '나와 닮은 동료', 겁재: '경쟁하는 사람', 식신: '꾸준히 만들어 내는 힘', 상관: '거침없이 표현하는 힘', 편재: '크게 굴리는 돈', 정재: '꾸준히 모으는 돈', 편관: '압박과 도전', 정관: '규칙과 책임', 편인: '남다른 직감과 배움', 정인: '배움과 도움' };
  var TG10 = PT.TG10 || { 비견: '내 이름으로 서고, 내 방식대로 일을 끌고 가고 싶어지는', 겁재: '경쟁이 붙고 승부를 걸 일이 많아지는, 돈이 나가기도 쉬운', 식신: '좋아하는 일에 몰두하고, 재주를 결과물로 만들어 내기 좋은', 상관: '하고 싶은 말이 많아지고, 틀을 깨고 새 방식을 시도하고 싶어지는', 편재: '일을 크게 벌이고 넓게 움직이며 돈이 크게 오가는', 정재: '꾸준히 벌고 모으며 살림을 단단히 다지는', 편관: '압박과 도전이 커지지만 버텨 낸 만큼 자리가 생기는', 정관: '조직 안에서 맡은 책임이 커지고 평가와 인정이 따라오는', 편인: '남들과 다른 눈으로 보고, 혼자 깊이 파고드는 공부나 일에 마음이 가는', 정인: '배우고 자격을 갖추며, 도와주는 사람의 손을 잡기 좋은' };
  var UNS = { 장생: '새로 싹트는 힘', 목욕: '설레고 흔들리는 때', 관대: '한창 뻗어 가는 힘', 건록: '스스로 서는 힘', 제왕: '힘이 가장 센 때', 쇠: '힘을 고르며 다지는 때', 병: '기운이 처지기 쉬운 때', 사: '멈추고 돌아보는 때', 묘: '안으로 갈무리하는 때', 절: '끊고 새로 여는 때', 태: '새 싹을 품는 때', 양: '조용히 길러지는 때' };
  var SIN = { 겁살: '뺏길 일 조심', 재살: '갑작스러운 일 조심', 천살: '뜻밖의 일 조심', 지살: '바깥으로 움직이는 때', 연살: '사람을 끄는 매력', 월살: '일이 막히는 때 조심', 망신살: '체면 조심', 장성살: '앞장서는 때', 반안살: '자리를 얻는 때', 역마살: '움직임과 변화', 육해살: '몸 관리 조심', 화개살: '혼자 깊이 파고드는 때' };
  var COND = { 순풍: '흐름이 순한 때', 보통: '무난한 때', 주의: '살펴 갈 때', 부담: '버거운 때' };
  var KIND = { 운: '10년', 해: '해', 달: '달' };
  function plainTitle(tg, kind) { return (D.TG_DO[tg] || '새 흐름을 맞는') + ' ' + (KIND[kind] || kind || '시기'); }
  function tgTags(x) { var a = TG_TAG[x.stemTG], b = TG_TAG[x.branchTG]; return a && b ? (a === b ? a : a + '·' + b) : (a || b || ''); }
  // 근거 접기 한 줄: 간지·십성·12운성·12신살·용신 역할(명리 용어 그대로)
  function termLine(r, name) { return name + ' — ' + r.gz + ' · 천간 ' + r.x.stemTG + (r.stemRole ? '(' + r.stemRole + ')' : '') + ' · 지지 ' + r.x.branchTG + (r.brRole ? '(' + r.brRole + ')' : '') + (r.unseong ? ' · 12운성 ' + r.unseong : '') + (r.sinsal ? ' · 12신살 ' + r.sinsal : '') + (r.cond ? ' · ' + r.cond : '') + (SEA[r.season] ? ' · ' + SEA[r.season] : '') + (r.volatile ? ' · 원국과 충·형 겹침' : ''); }
  function basisLines(lines) { return basis(lines.filter(Boolean).map(function (t) { return '<p class="dp-note">' + esc(t) + '</p>'; }).join('')); }

  function stemEl(gzK) { var i = D.STEMS.indexOf(String(gzK).charAt(0)); return i >= 0 ? D.STEM_EL[i] : null; }
  function roleOf(H, gzK, which) { var u = H.sd.usefulElements; if (!u) return ''; var br = which === 'branch' ? (BR_EL[String(gzK).charAt(1)] || null) : stemEl(gzK); return br ? u.roles[br] || '' : ''; }
  var BR_EL = { 자: '수', 축: '토', 인: '목', 묘: '목', 진: '토', 사: '화', 오: '화', 미: '토', 신: '금', 유: '금', 술: '토', 해: '수' };
  var ROLE_PLAIN = { 용신: '내게 가장 필요한 기운이 들어와 일이 잘 풀리기 쉬워요', 희신: '내게 필요한 기운을 거들어 주는 기운이 들어와 힘이 붙어요', 한신: '크게 돕지도 막지도 않는 무난한 기운이 들어와요', 구신: '나를 지치게 하는 쪽을 거드는 기운이 들어와 힘이 빠지기 쉬워요', 기신: '내게 버거운 기운이 강하게 들어와 일이 무겁게 느껴지기 쉬워요' };
  var ROLE_TERM = { 용신: '내게 가장 필요한 기운이 들어와 흐름을 크게 도와줌', 희신: '용신을 돕는 기운이 들어와 힘을 보탬', 한신: '무난한 기운', 구신: '기신을 돕는 기운이 들어와 힘이 빠지기 쉬움', 기신: '맞지 않는 기운이 강하게 들어와 부담이 커지기 쉬움' };
  function volatileOf(x) { var o = x.ev && x.ev.flow && x.ev.flow.overlays; return !!(o && o.volatility && o.volatility.active); }
  function seasonOf(x) { return R.SajuData.seasonOf(x.ev); }
  function row(H, x, label, kind) { // 한 기간(대운·세운·월운)의 공통 값
    var M = H.M, gz = M.gzNameK(x), se = seasonOf(x), vol = volatileOf(x), sc = D.scoreOf(x), pct = D.pct10(sc);
    return { x: x, gz: gz, season: se, volatile: vol, pct: pct, label: label, title: plainTitle(x.stemTG, kind),stemRole: roleOf(H, gz, 'stem'), brRole: roleOf(H, gz, 'branch'), cond: x.ev && x.ev.flow && x.ev.flow.condition && x.ev.flow.condition.name, unseong: x.unseong, sinsal: x.sinsal12 };
  }
  // 2026-12-05 기회·방어 후보 이유: 10년·해·달 화면이 같은 문장을 되풀이하지 않게 시간 단위마다 말을 다르게 쓴다.
  // [천간(겉으로 드러남), 지지(바탕에 깔림)] × { 10년, 해, 달 }
  var WHY_ROLE = {
    용신: { '10년': ['이 10년은 진짜 기회예요. 내게 가장 필요한 기운이 10년 내내 들어와, 묵혀 둔 일이 이때 풀려요', '겉으론 조용해도 10년 내내 바닥에서 꼭 필요한 기운이 받쳐 줘요. 이때 버틴 사람이 나중에 웃어요'],
      해: ['내게 가장 필요한 기운이 정면으로 들어오는 해예요. 이때 안 움직이면 아까운 거예요', '드러나진 않아도 바닥에 꼭 필요한 기운이 깔린 해예요. 미뤄 둔 일을 꺼내도 받쳐 줘요'],
      달: ['꼭 필요한 기운이 들어오는 달이에요. 같은 일이 평소보다 확실히 가볍게 풀려요', '티는 안 나도 이 달 바닥에 꼭 필요한 기운이 깔려 있어요. 미루던 연락 하나 하기 딱 좋아요'] },
    희신: { '10년': ['내게 필요한 힘을 받쳐 주는 흐름이 10년 동안 이어져요. 한 번 쌓은 게 잘 안 무너지는 시기예요', '눈에 띄진 않아도 10년 내내 뒤에서 힘을 보태 주는 흐름이 있어요. 혼자 하는 것 같아도 덜 지쳐요'],
      해: ['필요한 힘을 거들어 주는 흐름이 들어와, 밀어붙인 만큼 앞으로 나가요', '크게 드러나진 않아도 바탕에서 필요한 힘을 거들어 줘요. 혼자 버티던 일에 숨통이 트여요'],
      달: ['필요한 힘을 거들어 주는 흐름이라 손이 가볍게 움직이는 달이에요', '눈에 띄진 않아도 바탕에서 힘을 조금씩 보태 주는 달이에요'] },
    기신: { '10년': ['솔직히 버거운 10년이에요. 나와 안 맞는 기운이 강하게 들어와 같은 일도 두 배로 무겁고, 판을 넓히면 넓힌 만큼 잃기 쉬워요', '겉으론 조용해도 10년 내내 바닥에 버거운 기운이 깔려 있어요. "왜 이렇게 안 풀리지"가 입버릇이 되기 쉬워요'],
      해: ['안 좋은 해예요. 버거운 기운이 강하게 들어와 일이 평소보다 무겁고, 무리하게 벌인 일은 손해로 돌아오기 쉬워요', '겉으론 멀쩡해도 바탕에 버거운 기운이 깔린 해예요. 지쳐 있으면서 괜찮은 척하는 게 제일 위험해요'],
      달: ['버거운 기운이 강한 달이에요. 하던 일도 무겁고, 이 달에 새로 벌인 일은 대개 짐이 돼요', '겉으론 조용해도 바닥에 버거운 기운이 깔린 달이에요. 큰 결정은 다음 달로 넘기는 게 이득이에요'] },
    구신: { '10년': ['나를 지치게 하는 쪽에 힘이 실리는 10년이에요. 한 번에 무너지진 않아도 기운이 서서히 빠지고, 쉬는 걸 미룬 만큼 나중에 한꺼번에 갚게 돼요', '겉으론 조용해도 10년 내내 바탕에서 힘이 조금씩 새요. 돈이든 체력이든 "이 정도쯤이야"가 쌓이는 시기예요'],
      해: ['나를 지치게 하는 쪽에 힘이 실리는 해예요. 열심히 하는데 남는 게 없다는 느낌, 그게 이 해의 정체예요', '겉으론 조용해도 바탕에서 힘이 조금씩 빠지는 해예요. 약속을 줄이지 않으면 연말엔 바닥나요'],
      달: ['나를 지치게 하는 쪽에 힘이 실리는 달이라 쉽게 피곤해요. 이 달 짜증은 대부분 체력 문제예요', '겉으론 조용해도 바탕에서 힘이 새는 달이에요. 일정 하나를 빼는 게 이 달 최고의 수비예요'] } };
  var WHY_TG_END = { '10년': ' 시기예요', 해: ' 해예요', 달: ' 달이에요' };
  var WHY_VOL = { '10년': '판이 크게 흔들리는 10년이에요. 이사·이직처럼 자리와 계획이 바뀌기 쉬우니, 버틸 돈과 체력부터 쌓아 둬야 해요', 해: '판이 크게 흔들리는 해예요. 이사·이직처럼 자리나 계획이 바뀌기 쉽고, 욱해서 내린 결정은 되돌리기 어려워요', 달: '일정과 계획이 갑자기 뒤집히기 쉬운 달이에요. 이 달엔 "일단 해 보자"가 제일 비싼 말이에요' };
  var WHY_LOW = { '10년': '흐름이 낮은 10년이에요. 새로 벌이면 들인 만큼 못 건지기 쉬워서, 지키는 게 곧 버는 거예요', 해: '흐름이 낮은 해예요. 새 일을 벌이면 손해 볼 가능성이 커서, 이 해는 지킨 만큼이 남는 거예요', 달: '흐름이 낮은 달이에요. 새 일보다 하던 일을 마무리해야 손해가 없어요' };
  var SAME_AGAIN = { '10년': ['이 10년에도 앞 순위와 같은 결의 도움 기운이 또 들어와요', '이 10년에도 앞 순위와 같은 결의 부담 기운이 이어져요. 한 번 겪었다고 방심하면 안 돼요'], 해: ['이 해에도 앞 순위와 같은 도움 기운이 한 번 더 들어와요. 앞에서 놓쳤다면 여기서 잡으면 돼요', '이 해에도 앞 순위와 같은 부담 기운이 한 번 더 들어와요. 같은 실수를 두 번 하기 쉬운 해예요'], 달: ['이 달도 앞 순위와 같은 도움 기운을 받아요', '이 달도 앞 순위와 같은 부담 기운이 겹쳐요. 앞 달에 무리했다면 여기서 티가 나요'] };
  function roleWhy(r, unit, re) { var R2 = r.stemRole && re.test(r.stemRole) ? [r.stemRole, 0] : r.brRole && re.test(r.brRole) ? [r.brRole, 1] : null; return R2 && WHY_ROLE[R2[0]] ? (WHY_ROLE[R2[0]][unit] || WHY_ROLE[R2[0]].해)[R2[1]] : ''; }
  function whyOpen(r, unit) { var a = [roleWhy(r, unit, /용신|희신/)];
    a.push(TG10[r.x.stemTG] ? TG10[r.x.stemTG] + (WHY_TG_END[unit] || ' 때예요') : ''); return a.filter(Boolean).slice(0, 2).join('. ') + '.'; }
  function whyGuard(r, unit) { var a = [roleWhy(r, unit, /기신|구신/)].filter(Boolean);
    if (r.volatile) a.push(WHY_VOL[unit] || WHY_VOL.해); if (!a.length) a.push(WHY_LOW[unit] || WHY_LOW.해); return a.slice(0, 2).join('. ') + '.'; }
  // 근거 접기용(명리 용어 그대로)
  function whyTerm(r, good) { var a = [], re = good ? /용신|희신/ : /기신|구신/; if (r.stemRole && re.test(r.stemRole)) a.push('천간이 ' + r.stemRole + ' 자리(' + ROLE_TERM[r.stemRole] + ')'); else if (r.brRole && re.test(r.brRole)) a.push('지지가 ' + r.brRole + ' 자리(' + ROLE_TERM[r.brRole] + ')');
    if (good) a.push('천간 십성 ' + r.x.stemTG); else if (r.volatile) a.push('원국과 충·형이 겹쳐 변동성 큼'); return a.join(' · '); }
  // 꺾은선 그래프(SVG): 점마다 라벨. cur = 지금 위치 인덱스
  function line(rows, labels, cur) {
    var W = 320, Hh = 130, pad = 22, n = rows.length, xs = rows.map(function (_, i) { return pad + (W - pad * 2) * (n === 1 ? .5 : i / (n - 1)); }), ys = rows.map(function (r) { return Hh - 26 - (Hh - 52) * (r.pct / 100); });
    var d = xs.map(function (x, i) { return (i ? 'L' : 'M') + x.toFixed(1) + ',' + ys[i].toFixed(1); }).join(' '), area = d + ' L' + xs[n - 1].toFixed(1) + ',' + (Hh - 26) + ' L' + xs[0].toFixed(1) + ',' + (Hh - 26) + ' Z';
    return '<div class="dp-chart"><svg viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="시기별 흐름 그래프"><line x1="' + pad + '" x2="' + (W - pad) + '" y1="' + (Hh - 26 - (Hh - 52) * .5) + '" y2="' + (Hh - 26 - (Hh - 52) * .5) + '" class="dp-mid"/><path d="' + area + '" class="dp-area"/><path d="' + d + '" class="dp-line"/>' +
      rows.map(function (r, i) { return '<circle cx="' + xs[i].toFixed(1) + '" cy="' + ys[i].toFixed(1) + '" r="' + (i === cur ? 5 : 3) + '" class="' + (i === cur ? 'dp-dot cur' : 'dp-dot') + (r.pct >= 62 ? ' up' : r.pct <= 40 ? ' dn' : '') + '"/><text x="' + xs[i].toFixed(1) + '" y="' + (Hh - 8) + '" text-anchor="middle" class="dp-xl">' + esc(labels[i]) + '</text>'; }).join('') + '</svg><p class="dp-chartnote">선이 높을수록 나아가기 좋은 때, 낮을수록 쌓고 지키는 때예요(점수가 아니라 계절의 흐름).</p></div>';
  }
  function card(r, big, sub, isNow) { // 기간 카드
    return '<div class="dp-tl' + (isNow ? ' now' : '') + (r.pct >= 62 ? ' up' : r.pct <= 40 ? ' dn' : '') + '"><div class="dp-tl1"><b>' + esc(big) + '</b><small>' + esc(sub) + '</small></div><div class="dp-tl2"><div class="dp-tlh">' + esc(r.label) + (isNow ? ' <span class="dp-now">지금</span>' : '') + '</div><div class="dp-tlt">' + esc(r.title) + '</div>' + (r.blunt ? '<p class="dp-tlb">' + esc(r.blunt) + '</p>' : '') + bar('', r.pct, { cls: 'dp-slim', color: r.pct >= 62 ? '#5FBF9A' : r.pct <= 40 ? '#FF9A3C' : '#D5B97F', text: SEA[r.season] || COND[r.cond] || r.cond || '' }) +
      '<div class="dp-tags">' + (r.cond ? chip(COND[r.cond] || r.cond, /주의/.test(r.cond) ? 'warn' : '') : '') + (tgTags(r.x) ? chip(tgTags(r.x)) : '') + (r.unseong ? chip(UNS[r.unseong] || r.unseong) : '') + (r.sinsal ? chip(SIN[r.sinsal] || r.sinsal) : '') + (r.volatile ? chip('흔들림 큼', 'warn') : '') + '</div></div></div>';
  }
  function cands(rows, nameOf, unit) { // 기회 후보 / 방어 후보
    // 2026-12-06 한 구간이 기회와 방어 두 목록에 함께 나오지 않게: 흐름이 낮은(42 이하) 구간은 기회에서 빼고, 기회에 든 구간은 방어에서 뺀다
    var open = rows.filter(function (r) { return (OPEN[r.season] || r.pct >= 60) && r.pct > 42; }).sort(function (a, b) { return b.pct - a.pct; }).slice(0, 3), guard = rows.filter(function (r) { return (r.season === 'defense' || r.volatile || r.pct <= 42) && open.indexOf(r) < 0; }).sort(function (a, b) { return a.pct - b.pct; }).slice(0, 3);
    var used = {}, li = function (r, i, why) { var good = why === whyOpen, t = why(r, unit), rw = roleWhy(r, unit, good ? /용신|희신/ : /기신|구신/);
      if (rw && used[rw]) t = t.replace(rw, (SAME_AGAIN[unit] || SAME_AGAIN.해)[good ? 0 : 1]); if (rw) used[rw] = 1;   // 같은 목록 안에서 같은 이유 문장은 한 번만
      return '<li><span>' + (i + 1) + '순위 · <b>' + esc(nameOf(r)) + '</b> <small>' + esc(SEA[r.season] || '') + '</small></span><em>' + esc(t) + '</em></li>'; };
    var terms = open.map(function (r) { return '기회 · ' + nameOf(r) + ' (' + r.gz + '): ' + whyTerm(r, true); }).concat(guard.map(function (r) { return '방어 · ' + nameOf(r) + ' (' + r.gz + '): ' + (whyTerm(r, false) || '흐름 점수 낮음') + ' · 흐름 점수 ' + r.pct; }));
    return '<div class="dp-pc"><div class="dp-pro"><h4>기회를 잡을 ' + unit + ' 후보</h4><ul>' + (open.length ? open.map(function (r, i) { return li(r, i, whyOpen); }).join('') : '<li><span>한 방에 뒤집을 기회 구간은 안 보여요 — 대신 꾸준히 쌓은 만큼은 그대로 남는 시기예요</span></li>') + '</ul></div><div class="dp-con"><h4>방어해야 할 ' + unit + ' 후보</h4><ul>' + (guard.length ? guard.map(function (r, i) { return li(r, i, whyGuard); }).join('') : '<li><span>크게 무너질 구간은 없어요 — 그래도 방심하면 작은 구멍부터 새요</span></li>') + '</ul></div></div>' + basisLines(terms);
  }

  // ───────── 대운 · 나이대별 솔직한 한마디 ─────────
  // 구성: 나이대의 현실 + 십성이 그 나이에 만드는 모습(어린 시기/한창/노년 3종) + 흐름 적합도 한 줄. 좋은 말만 하지 않는다.
  var AGE_REAL = [
    '아직은 부모와 환경이 선택을 대신하는 나이예요. 이 시기 문제는 대부분 아이보다 환경에서 오고, 공부 습관과 집안 분위기가 결과를 갈라요.',
    '입시·진로·첫 사회 경험이 한꺼번에 몰려오는 나이예요. "나중에 하지 뭐"로 미루면 출발선만 뒤로 밀리고, 남과 비교하며 제일 많이 흔들리는 때예요.',
    '취업·연애·결혼·돈이 한꺼번에 몰려와 비교가 제일 심한 나이예요. 남의 소식에 흔들려 방향을 이리저리 바꾸면, 40대에 그 값을 몇 배로 치러요.',
    '책임은 제일 큰데 체력은 내리막이 시작되는 나이예요. 새 판을 벌일 마지막 큰 기회이면서, 한 번 삐끗하면 만회할 시간이 확 짧아지는 때예요.',
    '지금까지 한 선택의 결과가 통장·건강·관계에 그대로 찍혀 나오는 나이예요. 뒤처졌다는 조급함에 거는 큰 베팅이 이때 제일 위험해요.',
    '일의 정점이 지나 수입이 줄기 시작할 때 건강·자녀·노후 문제가 한꺼번에 겹쳐요. 운이 좋아도 체력이 없으면 그 운을 못 누려요.',
    '버는 힘보다 지키는 힘이 중요해지는 나이예요. "이번 한 번만" 하고 서 준 보증, 혼자 정한 투자가 이 나이에 제일 크게 돌아와요.',
    '운보다 건강과 곁에 남은 사람이 삶의 질을 가르는 나이예요. 무리한 일정과 큰 결정을 혼자 끌어안는 고집이 제일 큰 적이에요.',
    // 2026-12-05 80대·90대 이후 카드가 70대 문장을 그대로 되풀이하지 않게 나이대별로 나눔
    '하루하루 컨디션과 곁에 있는 사람이 제일 큰 재산이 되는 나이예요. 병원·돈 문제를 혼자 해결하려는 자존심은 내려놓는 게 이득이에요.',
    '무엇을 더 이루기보다 편안하게 지내는 일이 제일 중요한 나이예요. "괜찮아"로 넘긴 몸의 작은 신호부터 먼저 들어 주세요.'];
  var TG_BLUNT = {
    young: { 비견: '또래와 대등하게 부딪혀 자존심 싸움이 잦은 시기예요. 지기 싫어서 고집을 세우다 혼자 남기 쉬워요.', 겁재: '친구와 비교하고 겨루는 마음이 커서 질투와 충동적인 소비·유행에 휩쓸리기 쉬워요. "쟤도 있는데"가 입에 붙는 때예요.', 식신: '재주는 있는데 편한 쪽으로만 흐르면 노는 데 시간을 다 써요. 하나를 끝까지 해 본 경험이 없으면 재주는 "잘했었는데"로만 남아요.', 상관: '말과 태도가 날카로워 어른·선생님과 자주 부딪혀요. 실력이 있어도 태도 하나로 평가가 깎이는 시기예요.', 편재: '용돈·친구·유행에 관심이 쏠려 공부가 뒷전이 되기 쉬워요. 이것저것 다 하는데 남는 게 없는 이유가 이거예요.', 정재: '성실해서 성과는 나와요. 대신 안전한 길만 골라 도전을 피하는 버릇이 이때 굳어요.', 편관: '엄한 환경·압박·경쟁 속에 놓이기 쉬워요. 견디면 단단해지지만, 겉으로 멀쩡해 보여도 마음이 먼저 다칠 수 있어 어른의 살핌이 필요해요.', 정관: '모범생으로 인정받는 만큼 눈치와 체면 때문에 하고 싶은 말을 속으로 삼켜요. "착하다"는 말 뒤에 쌓인 말이 많아요.', 편인: '생각은 깊은데 시작이 늦고 혼자 있는 시간이 늘어요. 혼자가 편한 건지, 다가가기 겁나는 건지는 스스로 알아야 해요.', 정인: '어른의 도움을 받기 좋은 때예요. 대신 기대기만 하면 스스로 해내는 힘은 안 자라요.' },
    adult: { 비견: '내 방식대로 밀고 가는 힘은 확실해요. 문제는 협업이 안 되면 혼자 지치고 비용만 는다는 거예요. 동업·공동 투자를 말로만 정하면 나중에 싸움거리가 돼요.', 겁재: '돈과 사람이 크게 드나드는 때예요. 경쟁·보증·충동 지출로 새는 속도가 버는 속도보다 빠르기 쉬워요. 번 만큼 남기는 구조가 먼저예요.', 식신: '일은 편한데, 그 편함이 함정이에요. 재주를 수입이나 결과물로 바꿔 두지 않으면 그냥 "좋았던 시절"로 끝나요.', 상관: '재능은 튀는데 말이 화근이에요. 상사·조직과 맞서서 이겨도 손해는 내 몫이에요. 퇴사·이직은 화가 식은 뒤에 정하세요.', 편재: '큰돈과 기회가 눈에 보여도 실제로 내 것이 되는 건 일부예요. 벌이는 속도만큼 잃는 속도도 빨라요. 투기성 투자는 한도부터 정하세요.', 정재: '안정적이에요. 대신 안전만 찾다 기회를 그냥 보내기 쉬워요. "모은 돈"이라고 믿는 것 중 일부는 그냥 묶여 있는 돈이에요.', 편관: '압박과 책임이 한꺼번에 몰려오는 때예요. 버티면 단단해지지만, 몰아붙이면 몸과 가장 가까운 관계부터 상해요. 쉬는 시간을 일정에 먼저 넣으세요.', 정관: '직책·평판은 따라와요. 그 대가로 체면과 규칙에 묶여 하고 싶은 걸 못 하고, 인정받는 만큼 짐도 같이 커져요.', 편인: '생각과 공부는 깊어지는데 실행이 늦어요. 준비만 하다 방향이 틀리면 돌고 돌아 시간만 가요. 작게라도 먼저 저질러 보는 게 답이에요.', 정인: '도움받기 좋은 때예요. 그런데 기대기만 하면 실력은 그대로예요. 도움이 지나가기 전에 자격·실력으로 바꿔 두세요.' },
    later: { 비견: '내 고집을 안 꺾으면 주변이 하나둘 멀어져요. 동료·형제와의 돈 문제는 "알아서 하겠지"로 두면 탈이 나요.', 겁재: '친구·가족에게 돈이 새기 쉬운 때예요. 빌려준 돈은 못 받는 돈이라고 생각하고, 보증은 서지 마세요.', 식신: '여유와 즐거움이 생기는 때예요. 대신 "이 나이에 뭘" 하며 식습관과 운동이 느슨해지기 쉬워요.', 상관: '말이 앞서 자녀·가까운 사람과 다투기 쉬워요. 맞는 말이어도 상대가 멀어지면 남는 게 없어요.', 편재: '큰돈을 한 번에 만회하려는 마음이 제일 위험해요. 노후 자금으로 하는 모험은 잃으면 다시 채우기 어려워요.', 정재: '잘 지키는 때예요. 그런데 지나친 절약이 사람을 멀어지게 해요. 쓸 때 안 쓰면 외로움이 그 값이에요.', 편관: '몸과 마음에 부담이 쌓이기 쉬운 때예요. "아직 괜찮다"는 생각보다 검진과 휴식이 먼저예요.', 정관: '명예와 체면에 매이기 쉬워요. 내려놓는 사람이 결국 평판도 지켜요.', 편인: '혼자 있는 시간이 길어지고 생각이 비관으로 흐르기 쉬워요. 사람을 만나는 약속을 일부러라도 만드세요.', 정인: '돌봄 받기 좋은 때예요. 다만 할 수 있는 것까지 맡기면 가족이 먼저 지쳐요.' } };
  // 흐름 적합도 한 줄: 같은 판정이 여러 10년에 나오면 나이대에 맞는 문장 여러 벌을 차례로 돌려 쓴다(2026-12-05, 같은 문장 5번 반복 해소)
  // 2026-12-09 등급 원칙: 순풍은 확실히 밀어 주고(뒤에 '다만' 없음), 부담은 분명히 말하고 막는 법을 붙이고, 주의(섞임)는 진짜 쟁점을 짚는다
  var COND_BLUNT = {
    순풍: { young: ['흐름이 확실히 도와주는 때예요. 해 보고 싶은 건 지금 다 해 봐도 돼요.', '바람이 등 뒤에서 부는 시기예요. 이때 해 본 작은 도전이 오래 가는 무기가 돼요.'],
      adult: ['흐름이 도와주는 10년이에요. 이때 안 움직이면 운 탓할 핑계도 없어요.', '바람이 등 뒤에서 부는 때예요. 서랍에 넣어 둔 계획, 지금 꺼내야 해요.', '흐름이 순한 10년이라 시작한 일이 확실히 덜 막혀요.', '도와주는 흐름이 있어요. 준비만 해 둔 걸 실제로 굴려야 할 때예요.'],
      later: ['흐름이 순해서 마음 편히 지내기 좋은 때예요. 이 복은 그냥 누려도 돼요.', '흐름이 도와주는 때예요. 해 보고 싶던 일, 나이 핑계 대지 말고 시작해 봐요.'] },
    주의: { all: ['좋고 나쁨이 섞인 흐름이에요. 잘 풀리는 줄 알고 방심한 자리에서 실수의 값이 평소보다 비싸게 나와요.', '좋은 날과 안 좋은 날이 섞인 흐름이에요. 이 시기엔 속도보다 확인이 이겨요.', '나와 안 맞는 기운이 군데군데 끼어 있어요. 거절 못 해서 떠안은 약속이 이 시기의 진짜 구멍이에요.'] },
    부담: { young: ['솔직히 버거운 시기예요. 나와 안 맞는 기운이 강해 무리하면 대가가 커요. 새로 벌이기보다 지금 가진 걸 지키는 쪽이 이겨요.', '버거운 기운이 강하게 들어오는 때예요. 판을 넓히면 흔들리기 쉬우니, 기본기부터 지키세요.'],
      adult: ['나와 잘 안 맞는 기운이 강한 10년이에요. 이때 무리하게 벌인 일은 대개 빚이나 후회로 남아요. 지키는 쪽이 이기는 시기예요.', '버거운 기운이 강하게 들어와요. 판을 넓히는 순간 가진 것까지 흔들리니, 지금 있는 걸 지키는 게 먼저예요.', '힘이 많이 드는 흐름이에요. 새 일보다 몸과 살림을 지키는 데 힘을 써야 손해가 없어요.'],
      later: ['버거운 기운이 강한 때예요. 큰 지출이나 보증 한 번이 모아 둔 것을 통째로 흔들 수 있어요.', '힘이 많이 드는 흐름이에요. 일을 줄이고 몸부터 챙기지 않으면 그 값을 몸이 치러요.', '버거운 기운이 이어지는 때예요. 계획은 작게, 쉬는 날은 넉넉히 잡아야 버텨요.'] } };
  var VOL_BLUNT = ['흔들림이 큰 구간이에요. 이때 "느낌이 왔다"며 내린 큰 결정은 나중에 뒤집기 어려워요.', '자리나 계획이 크게 바뀌기 쉬운 구간이에요. 이사·이직은 화나거나 들뜬 날 말고, 여유를 두고 정하세요.', '변동이 큰 구간이에요. 큰 결정일수록 날짜를 한 번 미뤄 보는 사람이 덜 잃어요.'];
  function bluntOf(r, cnt) { // 대운 한 칸의 솔직한 한마디. cnt = 같은 판정이 앞에서 몇 번 나왔는지 세는 칸(문장 돌려쓰기)
    cnt = cnt || {}; var mid = r.a1 + 5, b = mid < 13 ? 0 : mid < 23 ? 1 : mid < 33 ? 2 : mid < 43 ? 3 : mid < 53 ? 4 : mid < 63 ? 5 : mid < 73 ? 6 : mid < 83 ? 7 : mid < 93 ? 8 : 9;
    var g = b <= 1 ? 'young' : b <= 5 ? 'adult' : 'later', t = (TG_BLUNT[g] || {})[r.x.stemTG] || '';
    var pool = COND_BLUNT[r.cond] && (COND_BLUNT[r.cond][g] || COND_BLUNT[r.cond].all), k = r.cond + ':' + (COND_BLUNT[r.cond] && COND_BLUNT[r.cond][g] ? g : 'all'), cond = '';
    if (pool) { cond = pool[(cnt[k] || 0) % pool.length]; cnt[k] = (cnt[k] || 0) + 1; }
    var vol = ''; if (r.volatile) { vol = VOL_BLUNT[(cnt.vol || 0) % VOL_BLUNT.length]; cnt.vol = (cnt.vol || 0) + 1; }
    var age = AGE_REAL[b]; if (b >= 7) { var ka = 'age' + b; if (cnt[ka]) age = AGE_REAL[7 + (b - 7 + cnt[ka]) % 3]; cnt[ka] = (cnt[ka] || 0) + 1; } // 아주 늦은 나이 칸이 여러 개면 문장을 돌려 씀
    return [age, t, cond, vol].filter(Boolean).join(' ');
  }

  // ───────── 대운 ─────────
  S.deep_daewoon = function (H) {
    var M = H.M, sd = H.sd, list = H.ch.daeun.list, cur = -1, bcnt = {}, rows = list.map(function (x, i) { var r = row(H, x, M.gzNameK(x) + ' 대운', '운'); r.a1 = x.startAge; r.a2 = x.startAge + 9; r.y1 = x.startYear; r.blunt = bluntOf(r, bcnt); if (sd.currentDaewoon && sd.currentDaewoon.startYear === x.startYear) cur = i; return r; });
    var dec = function (r) { return r.a1 < 10 ? '유년' : r.a1 >= 100 ? '100세' : Math.floor((r.a1 + 4) / 10) * 10 + '대'; };
    var span = function (r) { return r.a1 + '~' + r.a2 + '세'; };
    var out = [scene(sec('', cap('10년 운 지도 · 10년마다 바뀌는 인생의 길') + '<p class="lead">인생에는 <b>10년마다 바뀌는 큰 길</b>이 있어요. ' + esc(who(H)) + '은 지금 <b>' + esc(cur >= 0 ? span(rows[cur]) + '의 10년' : '첫 10년 길이 열리기 전') + '</b>을 지나고 있어요. 좋은 10년은 좋다고, 버거운 10년은 버겁다고 그대로 적었어요.</p>' + line(rows, rows.map(function (r) { return r.a1 + '세'; }), cur) +
        basisLines(['대운: 10년 단위로 바뀌는 운. ' + (cur >= 0 ? '지금 대운 ' + rows[cur].gz + ' 대운(' + span(rows[cur]) + ')' : '아직 첫 대운 전'), '그래프 순서: ' + rows.map(function (r) { return r.gz + '(' + r.a1 + '세)'; }).join(' · ')]))),
      scene(sec('', cap('10년씩 보는 나의 인생 길') + rows.map(function (r, i) { return card(Object.assign({}, r, { label: i < cur ? '지나온 10년' : i === cur ? '이번 10년' : '다가올 10년' }), dec(r), span(r) + ' · ' + D.ageSpan(r.a1, r.a2), i === cur); }).join('') + basisLines(rows.map(function (r) { return termLine(r, span(r) + ' ' + r.gz + ' 대운'); }))))];
    out.push(scene(sec('', cap('10년 단위로 보는 기회와 방어') + cands(rows, function (r) { return span(r) + '의 10년'; }, '10년'))));
    return { title: '10년 운 지도', sub: '10년마다 바뀌는 인생의 길 · 시기별로 하게 될 일', scenes: out, rows: rows };
  };

  // ───────── 세운 ─────────
  S.deep_seun = function (H) {
    var M = H.M, sd = H.sd, Y = sd.nowYear, list = M.seunRange(H.ch, Y, Y + 9), rows = list.map(function (x, i) { var r = row(H, x, x.year + '년 ' + M.gzNameK(x), '해'); var d; try { d = M.evaluateDomainLuck(H.ch, x, 'seun'); } catch (e) { } r.love = d && d.love && d.love.score; r.wealth = d && d.wealth && d.wealth.score; r.year = x.year; return r; });
    var out = [scene(sec('', cap('해마다 운 지도 · 앞으로 10년') + '<p class="lead">해마다 바뀌는 운은 <b>그해의 날씨</b> 같아요. 10년마다 바뀌는 큰 길 위에서, 올해부터 10년을 한 해씩 봐요. 밀어붙일 해와 버텨야 할 해를 나눠서 볼 수 있게 해마다 제목을 붙였어요.</p>' + line(rows, rows.map(function (r) { return String(r.year); }), 0))),
      scene(sec('', cap('해마다 하게 될 일') + rows.map(function (r, i) { var c = card(Object.assign({}, r, { label: Y + i - sd.nowYear === 0 ? '올해' : i + '년 뒤' }), String(r.year), r.gz.replace(/^\d+년 /, '') + '년', i === 0); return c.replace('<div class="dp-tags">', '<div class="dp-tags">' + (r.love != null ? chip('연애 흐름 ' + r.love + '점') : '') + (r.wealth != null ? chip('돈 흐름 ' + r.wealth + '점') : '')); }).join('') +
        '<p class="dp-note">연애·돈 흐름 점수는 100점에 가까울수록 그 분야가 잘 풀리기 쉬운 해예요.</p>' + basisLines(['세운: 해마다 바뀌는 운(그해 간지). 연애·돈 점수는 세운의 연애운·재물운 지표.'].concat(rows.map(function (r) { return termLine(r, r.year + '년 세운'); }))))),
      scene(sec('', cap('해마다 보는 기회의 해 · 방어의 해') + cands(rows, function (r) { return r.year + '년'; }, '해')))];
    return { title: '해마다 운 지도', sub: '앞으로 10년, 해마다 하게 될 일', scenes: out, rows: rows };
  };

  // ───────── 월운 ─────────
  S.deep_wolun = function (H) {
    var M = H.M, sd = H.sd, Y = sd.nowYear, all = M.wolun(H.ch, Y).concat(M.wolun(H.ch, Y + 1)), now = H.now || Date.now(), ci = 0; all.forEach(function (x, i) { if (x.startMs <= now) ci = i; });
    var rows = all.slice(ci, ci + 12).map(function (x, i) { var r = row(H, x, '', '달'); r.m = new Date(x.startMs + 9 * 3600e3).getUTCMonth() + 1; r.term = x.termName; r.label = r.m + '월 ' + M.gzNameK(x); return r; });
    var dw = sd.currentDaewoon, se = sd.sewoon, chain = [dw && dw.ganzhi + ' 대운(' + (SEA[dw.season] || '') + ')', se && se.year + '년 ' + se.ganzhi + '(' + (SEA[se.season] || '') + ')', rows[0] && rows[0].m + '월 ' + M.gzNameK(all[ci]) + '(' + (SEA[rows[0].season] || '') + ')'].filter(Boolean);
    var chainPlain = [dw && '이번 10년: ' + (SEA[dw.season] || '흐름 계산 중'), se && '올해: ' + (SEA[se.season] || '흐름 계산 중'), rows[0] && '이번 달: ' + (SEA[rows[0].season] || '흐름 계산 중')].filter(Boolean);
    var md = function (r) { var d = new Date(r.x.startMs + 9 * 3600e3); return (d.getUTCMonth() + 1) + '월 ' + d.getUTCDate() + '일부터'; };
    var out = [scene(sec('', cap('달마다 운 지도 · 앞으로 12개월') + '<p class="lead">달마다 바뀌는 운은 <b>그달의 교통 상황</b> 같아요. 10년마다 바뀌는 큰 길 → 그해의 날씨 → 이번 달 교통 상황 순서로 겹쳐서 읽어요.</p><p class="dp-chain">' + chainPlain.map(esc).join('  →  ') + '</p>' + line(rows, rows.map(function (r) { return r.m + '월'; }), 0) + basisLines(['대운 → 세운 → 월운: ' + chain.join(' → ')]))),
      scene(sec('', cap('달마다 하게 될 일') + rows.map(function (r, i) { return card(Object.assign({}, r, { label: i === 0 ? '이번 달' : i + '달 뒤' }), r.m + '월', md(r), i === 0); }).join('') + '<p class="dp-note">여기서 달은 양력 1일이 아니라 계절이 바뀌는 날(절기)부터 세요.</p>' + basisLines(rows.map(function (r) { return termLine(r, r.label + ' 월운(' + r.term + ' 시작)'); })))),
      scene(sec('', cap('달마다 보는 기회의 달 · 방어의 달') + cands(rows, function (r) { return r.m + '월'; }, '달')))];
    return { title: '달마다 운 지도', sub: '앞으로 12개월, 달마다 하게 될 일', scenes: out, rows: rows };
  };

  // 건강 및 사고수: 엔진 지표를 생활 점검으로 번역한다. 의료·사건 예측은 하지 않는다.
  var CARE_NOTE = '사주로 본 참고 신호예요. 실제 건강 상태나 사고 가능성을 뜻하지 않고, 낮다고 안전하다는 뜻도 아니에요.';   // 2026-12-04 해요체·쉬운 말
  var CARE_ACTIONS = [
    { title: '휴식과 생활 리듬', text: '일정이 빽빽하다면 쉬는 시간을 먼저 확보하고, 잠과 식사 시간을 점검하세요.' },
    { title: '운전·장거리 이동을 한다면', text: '이동 시간을 여유 있게 잡고, 운전 중 휴대전화 사용을 피하며 모든 좌석의 안전벨트를 확인하세요.' },
    { title: '운동·도구 작업을 한다면', text: '보호장비와 주변 환경을 확인하고, 피로하거나 집중하기 어려울 때는 강도와 작업량을 줄이세요.' },
    { title: '몸에 불편함이 있다면', text: '운의 시기와 관계없이 의료진에게 상담하세요. 사주로 원인이나 치료 방법을 정하지 않아요.' }
  ];
  // 2026-12-06 띠 하나로: 70 이상 높음 · 55 이상 조금 높음 · 40 이상 보통 · 그 아래 낮음(47점은 '보통')
  function careBand(v) { return v >= 70 ? '높음' : v >= 55 ? '조금 높음' : v >= 40 ? '보통' : '낮음'; }
  function careHi(v) { return v >= 70 ? '평소보다 높게' : v >= 55 ? '평소보다 조금 높게' : '보통 수준이지만 앞으로 12개월 중에서는 높은 편으로'; }
  // 특히 챙길 시기 카드: 카드마다 같은 세 문장이 되풀이되지 않게 차례로 돌려 쓴다
  var CARE_LOAD = ['몸이 지치기 쉬운 때예요. "주말에 몰아서 쉬지 뭐"가 안 통하는 달이라, 쉬는 시간을 먼저 비워 두세요.', '피로가 쌓이기 쉬운 달이에요. 연달아 잡힌 약속 하나쯤 빼도 생각보다 아무도 서운해하지 않아요.', '몸이 무거워지기 쉬운 때예요. 잠을 줄여서 번 시간은 다음 날 그대로 빠져나가요.'];
  var CARE_CAU = ['서두르다 다치기 쉬운 때예요. 마음이 급한 날일수록 운전·이동·작업 전에 한 번 더 확인하세요.', '늦었다 싶을 때 몸이 먼저 뛰어나가는 달이에요. 길을 나서기 전 5분만 여유를 두세요.', '손발이 생각보다 먼저 나가기 쉬운 때예요. 계단·주방·운동할 때는 휴대전화를 잠깐 내려놓으세요.'];
  function bandKey(v) { return v >= 70 ? 'hi' : v >= 55 ? 'mid' : 'lo'; }
  function careKd(ms) { var d = new Date(ms + 9 * 3600e3); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() }; }
  function careMonth(r) { var a = careKd(r.startMs); return a.y + '년 ' + a.m + '월'; }
  function careSpan(r) { var a = careKd(r.startMs), b = r.endMs ? careKd(r.endMs - 864e5) : null; return a.m + '월 ' + a.d + '일부터 ' + (b ? (b.y !== a.y ? b.y + '년 ' : '') + b.m + '월 ' + b.d + '일까지' : '다음 절기 전까지') + (r.term ? ' (' + r.term + ' 절기부터 한 달)' : ''); }
  function careDate(ms) { return new Date(ms + 9 * 3600e3).toISOString().slice(0, 10); }
  function careCards(actions) { return actions.map(function (a) { return '<div class="dp-rem"><div class="dp-rem1"><b>' + esc(a.title) + '</b></div><p>' + esc(a.text) + '</p></div>'; }).join(''); }
  function careChart(rows, key, title) {
    var W = 360, bottom = 110, xs = rows.map(function (_, i) { return 25 + i * 310 / Math.max(1, rows.length - 1); });
    var points = rows.map(function (r, i) { return r[key] == null ? null : [xs[i], bottom - r[key] * .8]; });
    var paths = '', active = false;
    points.forEach(function (p) { if (!p) { active = false; return; } paths += (active ? ' L' : ' M') + p[0].toFixed(1) + ',' + p[1].toFixed(1); active = true; });
    return '<div class="dp-chart">' + cap(title) + '<svg viewBox="0 0 360 145" role="img" aria-label="' + esc(title + '。높을수록 점검 신호가 많아요. 월별 상세 값은 아래 표에 있어요.') + '">' + [40, 70].map(function (v) { return '<line x1="25" x2="335" y1="' + (bottom - v * .8) + '" y2="' + (bottom - v * .8) + '" stroke="currentColor" opacity=".2" stroke-dasharray="3 4"/>'; }).join('') + '<path d="' + paths + '" fill="none" stroke="#D7AA70" stroke-width="2.5"/>' + rows.map(function (r, i) { var p = points[i]; return (p ? '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + (i === 0 ? 5 : 3) + '" fill="#D7AA70"/>' : '') + '<text x="' + xs[i].toFixed(1) + '" y="132" text-anchor="middle" fill="currentColor" font-size="9">' + esc(r.month + '월') + '</text>'; }).join('') + '</svg><p class="dp-chartnote">' + (key === 'load' ? '위로 갈수록 몸을 더 쉬게 해야 하는 달이에요.' : '위로 갈수록 서두르지 말고 한 번 더 확인할 달이에요.') + ' 큰 점이 지금이에요.</p></div>';
  }
  S.deep_health = function (H) {
    var M = H.M, now = H.now || Date.now(), Y = H.sd.nowYear;
    var all = M.wolun(H.ch, Y).concat(M.wolun(H.ch, Y + 1)), ci = 0;
    all.forEach(function (x, i) { if (x.startMs <= now) ci = i; });
    var rows = all.slice(ci, ci + 12).map(function (x, i) {
      var next = all[ci + i + 1], domain = null;
      try { domain = M.evaluateDomainLuck(H.ch, x, 'wolun', { ms: x.startMs + 1 }); } catch (e) { }
      var h = domain && domain.health, a = domain && domain.accident;
      var load = h && h.components && h.components.load, caution = a && a.cautionIndex;
      return { startMs: x.startMs, endMs: next ? next.startMs : null, start: careDate(x.startMs), end: next ? careDate(next.startMs) : null,
        month: new Date(x.startMs + 9 * 3600e3).getUTCMonth() + 1, term: x.termName,
        load: typeof load === 'number' && isFinite(load) ? Math.round(load) : null,
        caution: typeof caution === 'number' && isFinite(caution) ? Math.round(caution) : null,
        recovery: h && h.components ? h.components.recovery : null,
        healthReasons: h && h.reasons || [], cautionReasons: a && a.reasons || [], chainNote: domain && domain.chainNote || '' };
    });
    var valid = rows.filter(function (r) { return r.load != null && r.caution != null; });
    var hiOf = function (r) { return Math.max(r.load, r.caution); }, candidates = valid.filter(function (r) { return hiOf(r) >= 55; }).sort(function (a, b) { return Math.max(b.load, b.caution) - Math.max(a.load, a.caution) || a.startMs - b.startMs; }).slice(0, 3).sort(function (a, b) { return a.startMs - b.startMs; });
    var onlyTop = false; if (!candidates.length && valid.length) { var tp = valid.slice().sort(function (a, b) { return hiOf(b) - hiOf(a) || a.startMs - b.startMs; })[0]; if (hiOf(tp) >= 40) { candidates = [tp]; onlyTop = true; } }
    var current = rows[0], out = [];
    var curPick = current && candidates.indexOf(current) >= 0;
    // 2026-12-06 같은 장 '건강·사고수 달력'은 흔드는 글자(충)·몸을 몰아붙이는 기운(편관)이 드는 달을 조심할 달로 꼽는다 — 이번 달에 그 신호가 있으면 '평소대로'라고 하지 않는다
    var curSig = ''; try { var cx = all[ci], crel = M.luckRelations ? M.luckRelations(H.ch, cx).rels : []; curSig = crel.some(function (r) { return r.type === '충'; }) ? '사주를 흔드는 글자가 들어와' : (cx.stemTG === '편관' || cx.branchTG === '편관') ? '몸을 몰아붙이는 기운이 들어와' : ''; } catch (e) { curSig = ''; }
    var intro = current && current.load != null && current.caution != null ? '지금 시기는 점수로 보면 몸이 지치기 쉬운 정도가 「' + careBand(current.load) + '」, 서두르다 다치기 쉬운 정도가 「' + careBand(current.caution) + '」이에요. ' + (current.load >= 40 && current.caution >= 40 ? '몸도 지치고 마음도 급해지기 쉬운 때예요. 쉬는 시간과 일정 여유를 먼저 챙기고, 운전·이동·작업이 있다면 한 번 더 확인하세요.' : current.load >= 40 ? '버티는 게 능사인 때가 아니에요. 쉬는 시간과 일정 여유부터 챙기세요.' : current.caution >= 40 ? '몸은 비교적 괜찮은데 마음이 앞서기 쉬워요. 운전·이동·작업이 있다면 한 번 더 확인하세요.' : curSig ? '점수는 낮지만 이번 달은 ' + curSig + ', 운전·이동·작업은 한 번 더 확인하세요.' : '몸도 일상도 크게 걸릴 게 없는 시기예요. 평소 리듬만 지키면 돼요.') + (curPick ? ' 이번 달은 아래 「특히 챙길 시기」에도 들어 있어요.' : '') : '지금 시기를 계산할 자료가 부족해요. 아래 일반 안내를 참고하세요.';
    out.push(scene(sec('', cap('건강과 사고 운 · 내 몸과 일상을 챙길 타이밍') + '<p class="lead">' + esc(intro) + '</p><p class="dp-note">' + esc(CARE_NOTE) + '</p>' + (H.ch.hourKnown ? '' : '<p class="dp-note">태어난 시간을 몰라 시간 기둥 없이 계산했어요.</p>'))));
    out.push(scene(sec('', cap('앞으로 12개월 · 생활 점검 지도') + careChart(rows, 'load', '몸이 지치기 쉬운 정도') + careChart(rows, 'caution', '서두르다 다치기 쉬운 정도') + '<p class="dp-note">그래프의 한 달은 1일이 아니라 계절이 바뀌는 날(절기)부터 다음 절기 전까지예요.</p><details><summary>달마다 숫자로 보기</summary>' + rows.map(function (r) { return '<p>' + esc(r.start + ' ~ ' + (r.end || '다음 절기') + ' · 지치기 ' + (r.load == null ? '-' : r.load) + ' · 다치기 ' + (r.caution == null ? '-' : r.caution) + ' (100이 가장 높음)') + '</p>'; }).join('') + '</details><p class="dp-note">그래프는 사주로 본 참고 신호라서, 실제 몸 상태는 그래프보다 내 느낌과 진료를 먼저 믿으세요.</p>')));
    var cc = {};
    out.push(scene(sec('', cap('특히 챙길 시기') + (candidates.length ? candidates.map(function (r) {
      var reasons = (r.load >= r.caution ? r.healthReasons : r.cautionReasons).slice(0, 2).map(function (v) { return typeof v === 'string' ? v : v.text || v.reason || ''; }).filter(Boolean);
      var isL = r.load >= r.caution, k = isL ? 'L' : 'C', n = cc[k] = (cc[k] || 0) + 1, v = isL ? r.load : r.caution;
      // 2026-12-06 읽기 쉽게: 'N월' 제목 + 쉬운 날짜, 무엇을 조심할지 꼬리표·정도 배지, 점수는 짧은 막대로
      return '<div class="dp-rem cw-card cw-' + bandKey(v) + '"><div class="cw-head"><b class="cw-mon">' + esc(careMonth(r)) + '</b><span class="cw-kind cw-' + (isL ? 'load' : 'cau') + '">' + (isL ? '몸이 지치기 쉬움' : '서두르다 다치기 쉬움') + '</span><span class="cw-band">' + esc(careBand(v)) + '</span></div><small class="cw-date">' + esc(careSpan(r)) + '</small><p>' + esc((isL ? CARE_LOAD : CARE_CAU)[(n - 1) % 3]) + '</p><div class="cw-meter"><span class="cw-bar"><i style="width:' + v + '%"></i></span><b>' + v + '점</b><small>100점이 가장 높음</small></div></div>'; }).join('') + (onlyTop ? '<p class="dp-note">앞으로 12개월은 대체로 보통이에요. 그중 가장 높은 달 하나만 골랐어요.</p>' : '') + basisLines(candidates.map(function (r) { var reasons = (r.load >= r.caution ? r.healthReasons : r.cautionReasons).slice(0, 2).map(function (v) { return typeof v === 'string' ? v : v.text || v.reason || ''; }).filter(Boolean); return r.start + ' ~ ' + (r.end || '다음 절기') + ': ' + (reasons.join(' · ') || '계산에서 부담·변동 신호가 높게 나옴'); }).concat(candidates.map(function (r) { return r.chainNote; }).filter(function (t, i, a) { return t && a.indexOf(t) === i; })))
      : '<p class="lead">' + (valid.length ? '앞으로 12개월 중 특히 조심할 시기는 없어요. 평소 안전 습관만 지켜 주세요.' : '계산 자료가 부족해 조심할 시기를 고르지 않았어요.') + '</p>') + (valid.length !== rows.length ? '<p class="dp-note">자료가 없는 달은 빼고 골랐어요.</p>' : ''))));
    out.push(scene(sec('', cap('내 생활에 해당하는 예방 행동') + '<p class="lead">내 생활을 다 알 수는 없어서 상황별로 골라 두었어요. 나에게 맞는 것만 골라 해 보세요.</p>' + careCards(CARE_ACTIONS) + '<p class="dp-note">교통안전 행동의 근거: <a href="https://www.who.int/news-room/fact-sheets/detail/road-traffic-injuries" target="_blank" rel="noopener noreferrer">WHO 교통안전 자료</a>. 사주 계산과 상관없는 일반 안전 안내예요.</p>')));
    out.push(scene(sec('', cap('개운법으로 이어지는 한 가지 실천') + '<p class="lead">' + esc(current && current.load >= 40 ? '이번 주 일정에 휴식 시간을 하나 먼저 넣어 보세요.' : current && current.caution >= 40 ? '다음 이동이나 작업 전에 확인할 항목 하나를 정해 보세요.' : '이번 주에 지킬 생활 습관 하나를 정해 보세요.') + ' 다음 개운법 챕터에서 내 생활에 맞는 실천으로 이어 가요.</p>')));
    return { title: '건강 및 사고수', sub: '내 몸과 일상을 챙길 타이밍', scenes: out, rows: rows };
  };
  // ───────── 개운법: 명리 근거 ─────────
  var EL = { 목: { color: '초록·청록', dir: '동쪽', num: '3·8', season: '봄', taste: '신맛(식초·과일)', time: '오전 3~9시', mat: '나무·식물·종이·면', act: '숲 산책, 식물 키우기, 새로운 공부 시작', env: '교육·기획·성장하는 분야' },
    화: { color: '붉은색·주황·보라', dir: '남쪽', num: '2·7', season: '여름', taste: '쓴맛(커피·쌉싸름한 채소)', time: '오전 9시~오후 3시', mat: '조명·전기·실크', act: '햇볕 쬐기, 사람 만나는 모임, 열정을 쓰는 운동', env: '방송·표현·사람을 상대하는 분야' },
    토: { color: '노랑·베이지·황토', dir: '중앙·남서쪽', num: '5·10', season: '환절기(늦여름)', taste: '단맛(곡물·고구마)', time: '오후 1~5시', mat: '흙·도자기·가죽', act: '꾸준한 루틴, 정리정돈, 걷기·텃밭', env: '안정·신용·중개·부동산 분야' },
    금: { color: '흰색·은색·회색', dir: '서쪽', num: '4·9', season: '가을', taste: '매운맛(생강·마늘)', time: '오후 3~9시', mat: '금속·유리·돌', act: '정리·결단, 호흡·근력 운동, 불필요한 것 비우기', env: '법·기술·금융·정밀한 분야' },
    수: { color: '검정·남색·짙은 파랑', dir: '북쪽', num: '1·6', season: '겨울', taste: '짠맛(해조류·생선)', time: '밤 9시~새벽 3시', mat: '물·유리·검은 소재', act: '수영·반신욕, 충분한 수면, 조용한 사색·기록', env: '연구·유통·이동·정보 분야' } };
  var ELKEY = ['목', '화', '토', '금', '수'];
  S.deep_remedy = function (H) {
    var sd = H.sd, u = sd.usefulElements, out = [], ch = H.ch, temp = ch.climate && ch.climate.temp, hum = ch.climate && ch.climate.hum;
    if (!u || u.fallback || !EL[u.yong]) return { title: '개운법의 근거', sub: '생활에서 확인할 보완 방향', scenes: [scene(sec('', cap('생활에서 확인할 보완 방향') + '<p class="lead">지금 계산만으로는 꼭 필요한 기운 하나를 정하기 어려워요. 모자란 기운만 보고 색·방향을 정하기보다, 앞에서 본 장점과 자주 겪는 부담을 기준으로 실천 한 가지를 정하고 결과를 확인해 보세요.</p>' + basisLines(['용신을 하나로 정하기 어려운 사주(판정 보류)라 오행 상징 개운은 싣지 않음.'])))] };
    var need = u ? [u.yong, u.hee].filter(Boolean) : [sd.weakestEl], avoid = u ? ELKEY.filter(function (e) { return /기신/.test(u.roles[e] || ''); }) : [], less = u ? ELKEY.filter(function (e) { return /구신/.test(u.roles[e] || ''); }) : [];
    var schoolName = { eokbu: '힘의 세기 맞추기', johu: '온도·습도 맞추기', tonggwan: '서로 누르는 두 기운 사이에 다리 놓기' }[u.school] || '고른 해석 기준';
    var schoolTerm = { eokbu: '억부', johu: '조후', tonggwan: '통관' }[u.school] || '종합';
    var en = function (e) { return (ELN[e] || e) + ' 기운'; };
    // 2026-12-05 쉬운 풀이: 본문에는 쉬운 역할 이름만, 명리 이름(용신·희신…)은 근거 접기로(만세력 상담자 화면은 그대로)
    var ROLE_EASY = { 용신: '가장 필요한 기운', 희신: '돕는 기운', 한신: '무난한 기운', 구신: '부담을 키우는 기운', 기신: '부담이 되는 기운' };
    var roleEasy = function (r) { return String(r || '').replace(/용신|희신|한신|구신|기신/g, function (k) { return ROLE_EASY[k]; }); };
    var bandEasy = { 신강: '센 편', 신약: '여린 편', 중화: '고른 편' };
    var cl = (temp > .4 ? '사주의 온도는 더운 편' : temp < -.4 ? '사주의 온도는 찬 편' : '사주의 온도는 고른 편') + (hum < -.3 ? '이고, 습도는 건조한 편이에요.' : hum > .3 ? '이고, 습도는 습한 편이에요.' : '이고, 습도도 고른 편이에요.') + ' 다섯 기운의 양이나 힘의 세기와는 따로 보는 값이에요.';
    var johu = ch.yongAll && ch.yongAll.johu;
    var conflicts = johu && johu.applicable && u.school !== 'johu' ? ELKEY.filter(function (e, i) { return /기신|구신/.test(u.roles[e] || '') && /용신|희신/.test(johu.roles[i] || ''); }) : [];
    var roleReason = avoid.length ? en(avoid[0]) + '은 가장 필요한 ' + en(u.yong) + '을 누르는 관계라 이 기준에서는 부담이 되는 기운으로 봐요. ' + (less[0] ? en(less[0]) + '은 그 부담을 키우는 기운이에요.' : '그 부담을 키우는 기운은 따로 두드러지지 않아요.') + ' 적은 기운이라고 늘 필요한 건 아니라서, 양이 적은 기운도 부담 쪽이 될 수 있어요.' : '';
    var clashNote = conflicts.length ? '보는 기준에 따라 판단이 달라요: ' + conflicts.map(function (e) { return en(e) + '은 ' + schoolName + ' 기준에서는 ' + roleEasy(u.roles[e]) + '이지만, 온도·습도 기준에서는 ' + roleEasy(johu.roles[ELKEY.indexOf(e)]) + '이에요'; }).join(' · ') + '. 이럴 때는 그 기운을 무조건 줄이라고 하지 않고, 두 기준의 방향을 나눠서 봐요.' : '';
    var remTerms = ['판정 기준: ' + schoolTerm + ' · 일간 강약 ' + sd.strength.band + ' · 용신 ' + u.yong + '(' + EL_HJ[u.yong] + ')' + (u.hee ? ' · 희신 ' + u.hee + '(' + EL_HJ[u.hee] + ')' : '') + (avoid.length ? ' · 기신 ' + avoid.join('·') : '') + (less.length ? ' · 구신 ' + less.join('·') : ''),
      '조후(한난조습): 온도 ' + (temp == null ? '-' : Math.round(temp * 100) / 100) + ' · 습도 ' + (hum == null ? '-' : Math.round(hum * 100) / 100) + (johu && johu.applicable ? ' · 조후 용신표 ' + ELKEY.map(function (e, i) { return e + ' ' + (johu.roles[i] || '-'); }).join(', ') : ''),
      '오행 비중: 부족 ' + (sd.lackEl || '없음') + ' · 최다 ' + sd.dominantEl, (ch.yong && ch.yong.log || []).join(' ')];
    out.push(scene(sec('', cap('개운법의 근거 · 내게 필요한 것과 부담이 되는 것') + '<p class="lead">개운 방향은 <b>내 힘의 세기·사주의 온도·다섯 기운끼리의 관계</b>를 함께 보고 정해요. 어떤 기운이 적다고 해서 그게 꼭 가장 필요한 기운이 되는 건 아니에요. ' + esc(who(H)) + '의 근거는 이래요.</p>' +
      '<div class="dp-why"><div><small>① 내 힘의 세기</small><b>' + esc(bandEasy[sd.strength.band] || sd.strength.band) + '</b><span>' + esc(sd.strength.band === '신강' ? '내 편 기운이 많아, 힘을 빼 주고 쓸 곳을 만들어 주는 기운이 필요해요' : sd.strength.band === '신약' ? '내 편 기운이 적어, 나를 받쳐 주는 기운이 필요해요' : '힘의 균형이 맞아, 치우침만 다듬으면 돼요') + '</span></div>' +
      '<div><small>② 사주의 온도·습도</small><b>' + (temp > 0.4 ? '더운 편' : temp < -0.4 ? '찬 편' : '고른 편') + '</b><span>' + esc(cl) + '</span></div><div><small>③ 다섯 기운의 많고 적음</small><b>' + esc((sd.lackEl ? en(sd.lackEl) + '이 적은 편' : '크게 모자란 기운 없음') + ' · ' + en(sd.dominantEl) + '이 가장 많음') + '</b><span>비율은 짜임을 보는 참고값이에요. 실제 보완 방향은 힘의 세기와 온도, 기운끼리 돕고 누르는 관계를 함께 보고 정해요.</span></div></div>' +
      '<p class="lead rd-hl">' + esc(sd.usefulElementMethods && sd.usefulElementMethods[u.school] && sd.usefulElementMethods[u.school].yong !== u.yong ? '여러 기준을 종합해 채워 줄 기운' : schoolName + ' 기준으로 채워 줄 기운') + ': <b>' + need.map(en).join(' · ') + '</b>' + (avoid.length ? '<br><span style="font-size:.9em">이 기준에서 부담이 되는 기운: ' + avoid.map(en).join(' · ') + (less.length ? ' (부담을 키우는 기운: ' + less.map(en).join('·') + ')' : '') + '</span>' : '') + '</p><p class="dp-note">' + esc(roleReason) + '</p>' + (clashNote ? '<p class="lead">' + esc(clashNote) + '</p>' : '') + basisLines(remTerms))));
    var advice = sd.usefulElementAdvice, methods = sd.usefulElementMethods || {}, comparison = [];
    ['eokbu', 'johu', 'tonggwan'].forEach(function (key) { var m = methods[key]; if (!m) return; comparison.push('<p class="dp-note">' + esc(({ eokbu: '힘의 세기로 보면', johu: '온도·습도로 보면', tonggwan: '서로 누르는 두 기운 사이에 다리를 놓는 쪽으로 보면' }[key]) + ': ' + (m.applicable ? '가장 필요한 기운은 ' + en(m.yong) + (m.hee ? ', 돕는 기운은 ' + en(m.hee) : '') + '이에요' : '이 사주에는 따로 맞출 조건이 없어요')) + '</p>'); });
    var adviceTerms = advice ? ['종합 판정: ' + (advice.verdict || '-') + ' · ' + (advice.why || '')].concat(['eokbu', 'johu', 'tonggwan'].map(function (key) { var m = methods[key]; return m ? ({ eokbu: '억부', johu: '조후', tonggwan: '통관' }[key]) + ': ' + (m.applicable ? '용신 ' + m.yong + ' · 희신 ' + m.hee : '해당 없음') : ''; })) : [];
    if (advice) out.push(scene(sec('', cap('여러 기준을 종합하면') + '<p class="lead">' + esc(advice.verdict === '병행' && !advice.agree ? '힘의 세기를 맞추는 ' + en(advice.eokYong) + '과 온도·습도를 맞추는 ' + en(advice.joYong) + '을 함께 봐요. 한 기준에서 부담인 기운도 다른 기준에서는 도움이 될 수 있어서, 어느 하나를 무조건 줄이라고 하지 않아요.' + (u.hee ? ' 아래 생활 개운법은 두 기준이 함께 돕는 ' + en(u.hee) + '을 길잡이로 삼았어요.' : '') : '기준마다 조금씩 달라도, 결국 ' + need.map(en).join('과 ') + '을 채우는 쪽으로 정리돼요.') + '</p>' + comparison.join('') + '<p class="dp-note">위 값은 기준마다 따로 계산한 결과예요. 종합 풀이는 타고난 사주 전체와 기준별 근거를 함께 읽어요.</p>' + basisLines(adviceTerms))));
    var currentRoot = sd.currentRoots;
    // 2026-12-04 쉬운 말: 엔진 요약(통근·근 유입·억부 같은 용어)은 접어 두고, 화면에는 '타고난 힘 + 지금 운이 받쳐 주는 정도'만
    if (currentRoot) { var rs = currentRoot.natalScore, rc = currentRoot.currentSupport; out.push(scene(sec('', cap('나를 받치는 힘 · 타고난 것과 지금 운') + '<p class="lead">' + esc('타고난 뿌리(나를 받쳐 주는 힘)는 ' + (rs >= 66 ? '단단한' : rs >= 40 ? '보통인' : '약한') + ' 편이고, 지금 운이 ' + (rc >= 66 ? '많이 받쳐 주고 있어요.' : rc >= 40 ? '어느 정도 받쳐 줘요.' : '크게 받쳐 주지는 않아요.')) + '</p>' + bar('타고난 뿌리', rs, { text: rs + '점' }) + bar('지금 운이 받쳐 주는 정도', rc, { text: rc + '점' }) + (currentRoot.stability == null ? '' : bar('지금의 안정감', currentRoot.stability, { text: currentRoot.stability + '점' })) + '<p class="dp-note">100점에 가까울수록 든든해요. 지금 운이 받쳐 줘도 타고난 힘이 바뀌지는 않아요(' + esc(currentRoot.asOfDate) + ' 기준).</p>' + basisLines([[currentRoot.summary].concat(currentRoot.changes.map(function (c) { return c.text; }), [currentRoot.fit.note, '억부 ' + currentRoot.fit.eokbuLabel + ' (' + currentRoot.fit.eokbuFit + ') · 조후 ' + currentRoot.fit.johuLabel + ' (' + currentRoot.fit.johuFit + ')']).filter(Boolean).join(' ')])))); }
    var it = function (e, label, key, why) { var d = EL[e]; return '<div class="dp-rem"><div class="dp-rem1"><b>' + esc(label) + '</b><span>' + esc(d[key]) + '</span></div><p><em>이렇게 고른 이유</em> ' + esc(why) + '</p></div>'; };
    var e1 = need[0] || sd.weakestEl, e2 = need[1] || e1, nm = en;
    out.push(scene(sec('', cap('생활 속 개운법') + it(e1, '입는 색', 'color', nm(e1) + '을 떠올리는 전통 상징색이에요. 실천할 마음을 기억하는 작은 도구로 써 보세요.') + it(e1, '머물면 좋은 방향', 'dir', nm(e1) + '은 ' + EL[e1].dir + '과 이어지는 전통 방위예요. 실제 공간은 이 상징보다 빛·소음·동선을 먼저 확인하세요.') + it(e1, '좋은 시간대', 'time', nm(e1) + '과 어울리는 전통 시간대예요. 중요한 일은 실제 집중력과 생활 일정에 맞춰 정하세요.') + it(e2, '곁에 둘 것', 'mat', nm(e2) + '과 어울리는 소재예요. 정리와 실천을 떠올리는 표시로 곁에 두면 돼요.') + it(e2, '행동으로 옮기기', 'act', nm(e2) + '의 상징을 생활 행동으로 옮긴 예시예요. 할 수 있는 활동 하나를 골라 해 보고, 생활 리듬이 어떻게 달라지는지 확인해 보세요.') + it(e1, '맞는 일의 환경', 'env', nm(e1) + '의 역할을 일하는 환경에 옮긴 예시예요. 실제 선택은 능력·경험·업무 조건을 함께 보고 정하세요.') +
      (avoid[0] ? '<div class="dp-rem warn"><div class="dp-rem1"><b>부담을 줄이는 실천</b><span>' + esc('과한 일정 · 확인 없이 떠안은 책임') + '</span></div><p><em>이렇게 고른 이유</em> ' + esc(nm(avoid[0]) + '에 해당하는 역할이 과해질 때 생기는 부담이에요. 색이나 시간을 피하기보다 되풀이되는 무리한 행동을 줄여 보세요.') + '</p></div>' : '') + basisLines(['오행 상징 배속: 용신 ' + e1 + '(' + EL_HJ[e1] + ') → 색 · 방위 ' + EL[e1].dir + ' · 시간 · 직업 환경' + (e2 !== e1 ? ' / 희신 ' + e2 + '(' + EL_HJ[e2] + ') → 소재 · 행동' : ''), avoid[0] ? '기신 ' + avoid[0] + '(' + EL_HJ[avoid[0]] + ') 역할이 과해질 때의 부담' : '']))));
    return { title: '개운법의 근거', sub: '무엇이 모자라고 넘치는지로 정한 생활 개운', scenes: out };
  };

  // ───────── 명소(명산대천·풍수 명당) ─────────
  var PLACES = {
    목: [['담양 죽녹원·메타세쿼이아길', '전남 담양', '명당·숲', '곧게 자라는 대나무와 숲이 막힌 마음을 위로 틔워 주는, 나무 기운이 좋은 곳'], ['제주 비자림·곶자왈', '제주', '숲', '천 년 숲의 푸른 생기, 자라고 회복하는 나무 기운이 강한 곳'], ['설악산 권금성·울산바위', '강원 속초', '명산', '동쪽 산의 맑고 밝은 기운, 새로운 시작과 도약에 좋다고 전해지는 곳'], ['강릉 정동진·경포 해돋이', '강원 강릉', '해돋이', '동쪽 바다에서 해가 솟는 자리, 나무와 불 기운이 함께 시작되는 곳'], ['오대산 월정사 전나무숲길', '강원 평창', '명산·사찰', '곧은 전나무 숲과 사찰의 고요함이 나무 기운과 안정을 함께 주는 곳']],
    화: [['여수 향일암 해돋이', '전남 여수', '해돋이·사찰', '남쪽 바다 절벽 위 일출 명소, 불 기운이 가장 강한 자리로 꼽히는 곳'], ['지리산 노고단', '전남 구례', '명산', '예부터 남쪽을 지키는 큰 산으로, 따뜻하고 웅장한 불과 흙 기운이 모인다고 전해지는 곳'], ['부산 해운대·동백섬', '부산', '해안 명소', '남쪽 해안의 밝고 열린 기운, 활력과 인연을 부르는 곳'], ['한라산 영실·백록담', '제주', '명산', '남쪽 화산의 불 기운, 열정과 돌파가 필요할 때'], ['남해 보리암 일출', '경남 남해', '기도 도량', '남쪽 바다를 내려다보는 기도처, 불 기운과 소원 성취로 알려진 곳']],
    토: [['안동 하회마을', '경북 안동', '풍수 명당', '낙동강이 마을을 감싸 도는, 연꽃이 물에 뜬 모양의 명당으로 흙 기운의 안정과 재물이 모인다는 곳'], ['경주 불국사·토함산', '경북 경주', '명산·사찰', '신라 천년의 땅, 흙 기운의 포용과 안정'], ['북한산 인수봉(삼각산)', '서울', '명산', '옛 한양 한가운데를 지키던 산으로, 중심을 잡아 주는 흙과 쇠 기운이 있는 곳'], ['계룡산 신원사', '충남 공주', '명산·기도 도량', '풍수에서 큰 기운이 모인다고 하는 산, 흙 기운의 묵직함'], ['속리산 법주사', '충북 보은', '명산·사찰', '땅의 기운을 갈무리해 두는 곳, 흙 기운과 평온']],
    금: [['강화 마니산 참성단', '인천 강화', '기운 명소', '단군이 제를 올렸다는 곳으로 한국의 대표적인 기운 명소, 쇠 기운의 단단함'], ['월출산 천황봉', '전남 영암', '명산', '바위 기운이 강한 서남쪽 명산, 쇠 기운과 결단'], ['변산반도 채석강·내소사', '전북 부안', '해안·사찰', '서해 절벽과 사찰, 맑고 단단한 쇠 기운'], ['태안 안면도 꽃지해변 일몰', '충남 태안', '일몰 명소', '서쪽 바다의 일몰, 쇠 기운의 정리와 마무리'], ['대구 팔공산 갓바위', '대구', '기도 도량', '소원을 들어준다고 알려진 돌부처, 쇠 기운과 집중']],
    수: [['양평 두물머리', '경기 양평', '풍수 명당', '두 강물이 만나는 자리, 물 기운과 인연·소통'], ['춘천 소양강·의암호', '강원 춘천', '호반', '북쪽의 맑은 물, 물 기운의 차분함'], ['울릉도·독도', '경북', '섬', '동해 한가운데 크게 흐르는 물 기운'], ["제주 정방폭포와 서귀포 바다", '제주', "폭포와 바다", '물이 바다로 곧장 떨어지는 폭포, 물 기운으로 마음을 맑게 씻어 내는 곳'], ['동해 묵호·추암 촛대바위 새벽', '강원 동해', '새벽 바다', '북동쪽 새벽 바다, 물 기운과 지혜']],
  };
  var ROLE_BASE = { 용신: 92, 희신: 83, 한신: 64, 구신: 50, 기신: 38 };
  var ROLE_FIT = { 용신: '나에게 가장 필요한', 희신: '나를 돕는', 한신: '무난하게 쉬어 가기 좋은', 구신: '가볍게 들르기 좋은', 기신: '가볍게 들르기 좋은' };
  // 명소 점수(챕터 본문과 개운의 성역이 같은 값을 쓴다): 용신·희신 오행에 맞춘 상위 7곳
  function placeList(sd) {
    var u = sd.usefulElements, list = [];
    ELKEY.forEach(function (e) { var role = u ? (u.roles[e] || '한신') : '한신'; PLACES[e].forEach(function (p, i) { var sc = (ROLE_BASE[role] || 60) - i * 2 + (e === sd.lackEl ? 4 : 0) + (u ? 0 : (e === sd.weakestEl ? 12 : 0)); list.push({ p: p, el: e, role: role, score: clamp(sc, 20, 98) }); }); });
    list.sort(function (a, b) { return b.score - a.score; });     return list.slice(0, 7);
  }
  S.deep_places = function (H) {
    var sd = H.sd, u = sd.usefulElements, top = placeList(sd);
    var out = [scene(sec('', cap('나에게 맞는 명산대천 · 풍수 명당') + '<p class="lead">' + esc(who(H)) + '에게 ' + esc(u ? '가장 필요한 ' + ELN[u.yong] + ' 기운' + (u.hee ? '과 이를 돕는 ' + ELN[u.hee] + ' 기운' : '') : '모자란 기운') + '을 방위·산세·물길로 풀어 <b>실제로 갈 수 있는 곳</b>을 점수 순으로 골랐어요. 전통적으로 알려진 기운의 해석이니, 여행 겸 기분 전환으로 가볍게 활용해 주세요.</p>' +
        basisLines([u ? '용신 ' + u.yong + '(' + EL_HJ[u.yong] + ')' + (u.hee ? ' · 희신 ' + u.hee + '(' + EL_HJ[u.hee] + ')' : '') + ' 오행의 방위·산세·물길로 고름' : '용신 판정이 없어 가장 약한 오행(' + sd.weakestEl + ') 기준으로 고름', '점수: 용신 92 · 희신 83 · 한신 64 · 구신 50 · 기신 38에서 시작해 순서·부족 오행을 반영']))),
      scene(sec('', (function () { var seenEl = {}; return top.map(function (x, i) { var first = !seenEl[x.el]; seenEl[x.el] = 1; return '<div class="dp-place"><div class="dp-rank">' + (i + 1) + '</div><div class="dp-pl1"><b>' + esc(x.p[0]) + '</b><small>' + esc(x.p[1] + ' · ' + x.p[2]) + '</small>' + bar('', x.score, { cls: 'dp-slim', color: D.EL_COLOR[x.el], text: x.score + '점' }) + '<p>' + esc((first ? (ROLE_FIT[x.role] || '') + ' ' + ELN[x.el] + ' 기운 — ' : '') + x.p[3]) + '</p></div></div>'; }).join(''); })() + basisLines(top.map(function (x, i) { return (i + 1) + '. ' + x.p[0] + ' — ' + x.el + '(' + EL_HJ[x.el] + ') · 나에게 ' + x.role + ' · ' + x.score + '점'; }))))];
    return { title: '나에게 맞는 명소', sub: '명산대천 · 풍수 명당 · 해돋이 순위', scenes: out };
  };

  /* ═════ 챕터 끼워 넣기 ═════ */
  var PLACEMENT = [['c03', 'deep_car'], ['c05', 'deep_proscons'], ['deep_proscons', 'deep_stages'], ['c06', 'deep_jobs'], ['c10', 'deep_spouse'], ['deep_spouse', 'deep_children'], ['c12', 'deep_ilju'], ['c14', 'deep_past'], ['c15', 'deep_daewoon'], ['c17', 'deep_seun'], ['c18', 'deep_wolun'], ['deep_wolun', 'deep_health'], ['c19', 'deep_remedy'], ['deep_remedy', 'deep_places']];
  function chapter(id, o, scenes, anchor) {
    var intro = { sceneId: id + '_in', sceneType: 'chapterIntro', subtitle: o.sub || '', compact: true };
    return { id: id, base: id, project: anchor.project || 'full', kind: 'life', accessLevel: anchor.accessLevel || 'free', title: o.title, subtitle: o.sub || '', headline: o.sub || '', introText: '', moduleCategories: [], scenes: [intro].concat(scenes), enabled: true, act: anchor.act, deep: true, aiEnabled: false, items: o.rows || null };
  }
  // rep.chapters 에 새 챕터를 끼운다(없는 앵커는 건너뜀). 하나가 실패해도 나머지는 계속한다.
  function augment(rep, H) {
    if (!rep || !rep.chapters || !H || !H.M || !H.ch || !H.sd) return rep; var done = 0;
    PLACEMENT.forEach(function (pl) {
      var i = -1; rep.chapters.forEach(function (c, k) { if ((c.base || c.id) === pl[0] || c.id === pl[0]) i = k; });
      if (i < 0 || rep.chapters.some(function (c) { return c.id === pl[1]; })) return;
      try { var o = S[pl[1]](H); if (!o || !o.scenes || !o.scenes.length) return; rep.chapters.splice(i + 1, 0, chapter(pl[1], o, o.scenes, rep.chapters[i])); done++; } catch (e) { if (root.console && console.warn) console.warn('deep ' + pl[1], e && e.message); }
    });
    // 상세 전생 이야기가 있으면 이전 전생 요약 챕터를 대체한다.
    if (rep.chapters.some(function (c) { return c.id === 'deep_past'; })) rep.chapters = rep.chapters.filter(function (c) { return (c.base || c.id) !== 'c14'; });
    rep.chapters.forEach(function (c, k) { c.no = k + 1; });
    rep.meta = rep.meta || {}; rep.meta.deep = done; return rep;
  }
  Object.assign(R.Deep, { augment: augment, PLACEMENT: PLACEMENT, PLACES: PLACES, placeList: placeList, line: line });
})(typeof window !== 'undefined' ? window : globalThis);
