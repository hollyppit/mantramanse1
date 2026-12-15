/* 어두운 내면 솔직 판정(2026-12-16, 사용자 "범죄·거짓말·사기·도박·유흥 등 어두운 내면도 솔직하게, 만세력에서만")
 *  · 만세력 원국 탭 상담자용 카드만. 상세풀이·고객 화면에는 내지 않는다(이 파일은 만세력 index.html 만 불러온다).
 *  · 엔진 값만 읽는다: SajuData 십성 비율·오행 비율·강약, ch.sinsal(양인·괴강·백호·천라지망·도화·홍염·효신·탕화·화개 등), ch.relations(형·귀문관·천간합),
 *    M.seunRange(앞으로 12년 세운). 새 점수 체계 없이 옛 명리 신호의 겹침만 센다.
 *  · 같은 기운이 직업으로 쓰이는 길(제화: 살인상생·식신제살, 말재주·기획·영업 등)을 함께 적는다. 실제 범죄·중독 여부를 판정하지 않는다.
 *  브라우저: window.MantraShadow
 */
(function (root) {
  'use strict';
  var VERSION = 'shadow-2-2026-12-16';
  var PIL = ['year', 'month', 'day', 'hour'], PIL_K = { year: '연주', month: '월주', day: '일주', hour: '시주' };
  var r0 = function (v) { return Math.round(+v || 0); };
  var AX = [
    { k: 'crime', label: '범법·관재', trig: ['편관', '상관', '겁재'] },
    { k: 'lie', label: '거짓말·사기', trig: ['상관', '편인', '겁재'] },
    { k: 'gamble', label: '도박·투기', trig: ['편재', '겁재'] },
    { k: 'party', label: '유흥·주색', trig: ['편재', '상관', '식신'] },
    { k: 'escape', label: '중독·도피', trig: ['편인', '편관'] },
    { k: 'anger', label: '분노·폭력', trig: ['겁재', '편관'] },
    { k: 'obsess', label: '집착·질투·의심', trig: ['편인', '겁재', '편관'] },
    { k: 'tyrant', label: '갑질·권력욕', trig: ['편관', '겁재'] },
    { k: 'depend', label: '의존·게으름', trig: ['정인', '편인'] },
    { k: 'unstable', label: '정신 불안·자기 파괴', trig: ['편인', '상관'] },
    { k: 'vfraud', label: '사기·배신 당함', trig: ['겁재', '비견'], hurt: 1 },
    { k: 'vlend', label: '돈 떼임·보증 사고', trig: ['겁재', '비견'], hurt: 1 },
    { k: 'vsuit', label: '구설·소송 휘말림', trig: ['상관', '편관'], hurt: 1 },
  ];
  var BLUNT = {
    crime: { high: '법·규칙과 정면으로 부딪히는 성향 뚜렷 — 관재·송사·폭력 사건 경계', mid: '욱하면 선을 넘는 기질 있음 — 관재수 주의', low: '범법 성향 약함' },
    lie: { high: '말을 꾸미고 사실을 비트는 성향 뚜렷 — 거짓말·사기(가해·연루) 경향', mid: '불리하면 말을 돌리는 기질 — 허언·과장 주의', low: '거짓·사기 성향 약함' },
    gamble: { high: '한 방을 노리는 성향 뚜렷 — 도박·투기로 큰돈 잃기 쉬움', mid: '투기 욕심 있음 — 빚내서 하는 투자 경계', low: '도박·투기 성향 약함' },
    party: { high: '술·이성·놀이에 깊이 빠지는 성향 뚜렷 — 주색으로 재물·관계 손실', mid: '즐거움에 약함 — 유흥 과소비 주의', low: '유흥 성향 약함' },
    escape: { high: '힘들 때 술·약·게임 등으로 숨는 성향 뚜렷 — 중독 경계', mid: '도피 기질 있음 — 혼자 마시는 술 주의', low: '중독·도피 성향 약함' },
    anger: { high: '욱하면 손이 먼저 나가는 형 — 폭언·폭력 사고 경계', mid: '화가 쌓이면 터지는 기질 — 다툼 주의', low: '분노 조절 무난' },
    obsess: { high: '한번 꽂히면 놓지 못함 — 집착·질투·의심으로 관계를 조임', mid: '의심이 많고 곱씹는 편 — 연락 집착 주의', low: '집착·질투 약함' },
    tyrant: { high: '남을 누르고 부리려는 성향 뚜렷 — 갑질·권력 다툼', mid: '자리 잡으면 고압적이 되기 쉬움', low: '권력욕 약함' },
    depend: { high: '받는 데 익숙하고 스스로 움직이지 않음 — 의존·게으름 뚜렷', mid: '기댈 곳이 있으면 늘어지는 편', low: '의존 성향 약함' },
    unstable: { high: '신경이 예민하고 극단으로 치닫기 쉬움 — 불안·우울·자해 위험 살필 것', mid: '혼자 곱씹다 가라앉는 기질 — 수면·우울 주의', low: '정서 안정' },
    vfraud: { high: '사기·배신을 당하기 쉬운 구조 뚜렷 — 가까운 사람·동업에서 뒤통수', mid: '사람을 쉽게 믿는 편 — 돈 얽힌 부탁 경계', low: '사기 피해 신호 약함' },
    vlend: { high: '빌려준 돈·보증으로 크게 잃는 구조 뚜렷', mid: '돈 빌려주면 돌려받기 어려운 편', low: '금전 피해 신호 약함' },
    vsuit: { high: '구설·송사에 휘말리기 쉬운 구조 뚜렷 — 계약·발언 문제로 법적 다툼', mid: '말 때문에 구설 오르기 쉬움', low: '구설·송사 신호 약함' },
  };
  var USE = {
    crime: '제화되면 군·경·검·의료(칼)·스포츠·현장 지휘로 쓰임',
    lie: '제화되면 말·글·기획·영업·연기·협상 재능으로 쓰임',
    gamble: '제화되면 사업 감각·시장 타이밍·영업으로 쓰임',
    party: '제화되면 서비스·예술·엔터·식음료 감각으로 쓰임',
    escape: '제화되면 연구·종교·상담·창작의 몰입력으로 쓰임',
    anger: '제화되면 추진력·승부욕·위기 대응으로 쓰임',
    obsess: '제화되면 꼼꼼함·검증·연구의 끈기로 쓰임',
    tyrant: '제화되면 조직 장악·관리·지휘 능력으로 쓰임',
    depend: '제화되면 학문·자격·보호받는 자리(공직·대기업)로 쓰임',
    unstable: '제화되면 예술·영성·상담의 섬세한 감각으로 쓰임',
    vfraud: '대처: 돈이 걸린 일은 혼자 정하지 말고 제3자에게 확인, 동업은 지분·권한을 문서로',
    vlend: '대처: 보증은 거절, 빌려줄 돈은 돌려받지 못해도 되는 만큼만',
    vsuit: '대처: 계약서·녹취·문서로 남기고, 공개된 자리에서 남 이야기 삼가기',
  };

  function build(M, ch, sd, opt) {
    if (!M || !ch || !sd || !sd.tenGods) return null;
    opt = opt || {};
    var tg = sd.tenGods || {}, g = sd.groups || {}, fe = sd.fiveElements || {}, band = (sd.strength || {}).band || '';
    var weak = /약/.test(band);
    var st = {}; PIL.forEach(function (p) { ((ch.sinsal || {})[p] || []).forEach(function (s) { (st[s.name] = st[s.name] || []).push(p); }); });
    var on = function (n) { return st[n] ? n + '(' + st[n].map(function (p) { return PIL_K[p]; }).join('·') + ')' : ''; };
    var rel = ch.relations || [];
    var stems = function (name) { return PIL.filter(function (p) { return p !== 'day' && sd.pillars[p] && sd.pillars[p].stemTG === name; }).length; };
    var t = function (n) { return +tg[n] || 0; };
    var day = sd.pillars.day || {};
    var out = {};
    var add = function (k, pts, why) { var o = out[k] || (out[k] = { s: 0, why: [], use: 0 }); o.s += pts; if (why) o.why.push(why); };

    // ── 범법·관재
    if (st['양인살']) add('crime', st['양인살'].some(function (p) { return p === 'day' || p === 'month'; }) ? 2 : 1, on('양인살'));
    if (st['괴강살']) add('crime', 1, on('괴강살'));
    if (st['백호대살']) add('crime', 1, on('백호대살'));
    if (st['천라지망']) add('crime', 2, on('천라지망'));
    if (t('편관') >= 20 && t('식신') < 5 && (g['인성'] || 0) < 10) add('crime', 3, '칠살무제(七殺無制) — 편관 ' + r0(t('편관')) + '%·식신·인성 없음');
    if (t('상관') >= 20 && stems('정관')) add('crime', 2, '상관견관(傷官見官) — 상관 ' + r0(t('상관')) + '%·정관 투간');
    var hy = rel.filter(function (r) { return r.kind === 'branch' && r.type === '형'; });
    if (hy.length >= 2 || hy.some(function (r) { return /삼형/.test(r.name || ''); })) add('crime', 2, '형살 중첩(' + hy.map(function (r) { return r.name || '형'; }).join('·') + ')');
    if (t('겁재') >= 25) add('crime', 1, '겁재 ' + r0(t('겁재')) + '%');
    if ((g['인성'] || 0) >= 15 && t('편관') >= 15) { add('crime', 0); out.crime.use = 1; out.crime.why.push('살인상생(殺印相生) — 제화'); }
    else if (t('식신') >= 12 && t('편관') >= 15) { add('crime', 0); out.crime.use = 1; out.crime.why.push('식신제살(食神制殺) — 제화'); }

    // ── 거짓말·사기
    if (t('상관') >= 25) add('lie', 2, '상관 ' + r0(t('상관')) + '% — 말 꾸밈');
    if (t('편인') >= 25) add('lie', 2, '편인 ' + r0(t('편인')) + '% — 속을 숨김·잔꾀');
    if (st['효신살']) add('lie', 1, on('효신살'));
    if (t('겁재') >= 20 && t('편재') >= 15) add('lie', 3, '겁재+편재 — 남의 돈을 끌어 씀');
    if (t('상관') >= 15 && t('편재') >= 15) add('lie', 2, '상관생재(편재) — 말로 돈을 만듦');
    var sh = rel.filter(function (r) { return r.kind === 'stem' && r.type === '천간합'; }).length;
    if (sh >= 2) add('lie', 1, '천간 다합 — 말·태도를 상대에 맞춰 바꿈');
    if (rel.some(function (r) { return r.kind === 'branch' && /귀문/.test(r.type || ''); })) add('lie', 1, '귀문관');
    if (t('정관') < 3 && t('정인') < 3) add('lie', 1, '정관·정인 부재 — 규범 약함');
    if (out.lie && (t('정관') >= 15 || t('정인') >= 15)) { out.lie.use = 1; out.lie.why.push('정관·정인이 잡아 줌 — 제화'); }

    // ── 도박·투기
    if (t('편재') >= 20) add('gamble', 2, '편재 ' + r0(t('편재')) + '%');
    if (t('겁재') >= 20) add('gamble', 2, '겁재 ' + r0(t('겁재')) + '%');
    if (t('편재') >= 15 && t('겁재') >= 15) add('gamble', 1, '편재+겁재 — 걸고 뺏기는 구조');
    if ((g['재성'] || 0) >= 40 && weak) add('gamble', 2, '재다신약(財多身弱)');
    if (st['십악대패일']) add('gamble', 1, on('십악대패일'));
    if (weak && stems('편재')) add('gamble', 1, '신약에 편재 투간');
    if (out.gamble && (g['인성'] || 0) >= 20 && t('겁재') < 15) { out.gamble.use = 1; out.gamble.why.push('인성이 욕심을 눌러 줌 — 제화'); }

    // ── 유흥·주색
    if (st['도화살']) add('party', 2, on('도화살'));
    if (st['홍염살']) add('party', 2, on('홍염살'));
    if (day.unseong === '목욕') add('party', 1, '일주 목욕(함지)');
    if ((g['식상'] || 0) >= 40) add('party', 2, '식상태과 — 식상 ' + r0(g['식상']) + '%');
    if ((fe['수'] || 0) >= 40) add('party', 2, '수(水) ' + r0(fe['수']) + '% — 주색 기운');
    if (t('편재') >= 20) add('party', 1, '편재 ' + r0(t('편재')) + '%');

    // ── 중독·도피
    if (t('편인') >= 25) add('escape', 2, '편인 ' + r0(t('편인')) + '% — 혼자 숨는 기질');
    if ((fe['수'] || 0) >= 40) add('escape', 1, '수(水) 과다');
    if (st['화개살']) add('escape', 1, on('화개살'));
    if (weak && (g['관성'] || 0) >= 30) add('escape', 1, '신약에 관살 ' + r0(g['관성']) + '% — 압박을 피해 숨음');
    if (t('편인') >= 20 && (g['식상'] || 0) < 8) add('escape', 1, '도식(倒食) 경향');

    // ── (2차) 분노·폭력
    var chung = rel.filter(function (r) { return r.kind === 'branch' && r.type === '충'; });
    if (st['양인살']) add('anger', st['양인살'].some(function (p) { return p === 'day' || p === 'month'; }) ? 2 : 1, on('양인살'));
    if ((fe['화'] || 0) >= 40) add('anger', 2, '화(火) ' + r0(fe['화']) + '% — 불같은 성미'); else if ((fe['화'] || 0) >= 30) add('anger', 1, '화(火) ' + r0(fe['화']) + '%');
    if (chung.length >= 2) add('anger', 2, '충 ' + chung.length + '곳(' + chung.map(function (r) { return r.name || '충'; }).join('·') + ')'); else if (chung.length) add('anger', 1, (chung[0].name || '충'));
    if (st['백호대살']) add('anger', 1, on('백호대살'));
    if (st['괴강살']) add('anger', 1, on('괴강살'));
    if (t('겁재') >= 25) add('anger', 1, '겁재 ' + r0(t('겁재')) + '%');
    if (out.anger && (t('식신') >= 12 || t('정관') >= 12)) { out.anger.use = 1; out.anger.why.push((t('식신') >= 12 ? '식신' : '정관') + '이 잡아 줌 — 제화'); }
    // ── 집착·질투·의심
    var wonjin = rel.some(function (r) { return r.kind === 'branch' && r.type === '원진'; }), gwimun = rel.some(function (r) { return r.kind === 'branch' && /귀문/.test(r.type || ''); });
    if (wonjin) add('obsess', 1, '원진');
    if (gwimun) add('obsess', 1, '귀문관');
    if ((t('정관') >= 8 && t('편관') >= 8) || (stems('정관') && stems('편관'))) add('obsess', 1, '관살혼잡');
    if ((t('정재') >= 8 && t('편재') >= 8) || (stems('정재') && stems('편재'))) add('obsess', 1, '정편재 혼잡');
    if (t('편인') >= 25) add('obsess', 2, '편인 ' + r0(t('편인')) + '% — 의심·곱씹음');
    if ((g['비겁'] || 0) >= 30) add('obsess', 1, '비겁 ' + r0(g['비겁']) + '% — 경쟁심·질투');
    // ── 갑질·권력욕
    if (t('편관') >= 25) add('tyrant', 2, '편관 ' + r0(t('편관')) + '%');
    if (st['양인살'] && t('편관') >= 15) add('tyrant', 2, '양인합살(羊刃合殺) — 칼과 권력');
    if (t('정관') < 3 && t('편관') >= 15) add('tyrant', 1, '정관 없이 편관만 — 규칙보다 힘');
    if (st['괴강살']) add('tyrant', 1, on('괴강살'));
    if (!weak && /강/.test(band) && t('편관') >= 15) add('tyrant', 1, '신강에 편관 — 남을 누르는 힘');
    if (out.tyrant && (g['인성'] || 0) >= 15) { out.tyrant.use = 1; out.tyrant.why.push('인성이 권력을 덕으로 바꿈 — 제화'); }
    // ── 의존·게으름
    if ((g['인성'] || 0) >= 40) add('depend', 3, '인성 ' + r0(g['인성']) + '% — 받기만 함'); else if ((g['인성'] || 0) >= 30) add('depend', 2, '인성 ' + r0(g['인성']) + '%');
    if ((g['식상'] || 0) < 8) add('depend', 2, '식상 ' + r0(g['식상']) + '% — 움직여 만드는 힘 약함');
    if ((g['재성'] || 0) < 8) add('depend', 1, '재성 ' + r0(g['재성']) + '% — 현실 감각 약함');
    if (out.depend && (g['식상'] || 0) >= 15) { out.depend.use = 1; out.depend.why.push('식상이 받은 것을 밖으로 냄 — 제화'); }
    // ── 정신 불안·자기 파괴
    if (st['탕화살']) add('unstable', 2, on('탕화살'));
    if (st['현침살']) add('unstable', 1, on('현침살'));
    if ((st['고신살'] || st['과숙살']) && t('편인') >= 20) add('unstable', 2, '고신·과숙에 편인 — 고립과 곱씹음');
    if (gwimun) add('unstable', 1, '귀문관 — 신경 예민');
    if ((fe['수'] || 0) >= 40 && weak) add('unstable', 1, '신약에 수(水) 과다 — 가라앉는 기운');

    // ── (당하는 쪽) 사기·배신 당함
    if ((g['비겁'] || 0) >= 30 && (g['재성'] || 0) <= 15) add('vfraud', 2, '비겁 ' + r0(g['비겁']) + '%·재성 ' + r0(g['재성']) + '% — 내 몫을 노리는 사람');
    if (weak && (g['재성'] || 0) >= 35) add('vfraud', 2, '신약에 재성 ' + r0(g['재성']) + '% — 감당 못 할 돈 이야기에 끌림');
    if ((g['인성'] || 0) >= 35) add('vfraud', 1, '인성 과다 — 사람을 쉽게 믿음');
    if (wonjin) add('vfraud', 1, '원진');
    if (gwimun) add('vfraud', 1, '귀문관');
    if (stems('겁재')) add('vfraud', 1, '겁재 투간');
    // ── 돈 떼임·보증 사고
    if (t('겁재') >= 20) add('vlend', 2, '겁재 ' + r0(t('겁재')) + '%');
    if (t('비견') >= 20) add('vlend', 1, '비견 ' + r0(t('비견')) + '%');
    if (day.branchTG === '겁재' || day.branchTG === '비견') add('vlend', 2, '일지 ' + day.branchTG + ' — 가까운 사람이 재물을 나눠 감');
    if ((g['재성'] || 0) < 10) add('vlend', 1, '재성 약 — 지킬 그릇 작음');
    if (stems('편재') && (g['비겁'] || 0) >= 25) add('vlend', 1, '편재 투간에 비겁 — 드러난 돈을 노림');
    // ── 구설·소송 휘말림
    if (t('상관') >= 15 && (stems('정관') || t('정관') >= 8)) add('vsuit', 2, '상관견관 — 윗사람·법과 마찰');
    if (st['천라지망']) add('vsuit', 2, on('천라지망'));
    var hy2 = rel.filter(function (r) { return r.kind === 'branch' && r.type === '형'; });
    if (hy2.length >= 2) add('vsuit', 2, '형 ' + hy2.length + '곳'); else if (hy2.length) add('vsuit', 1, hy2[0].name || '형');
    if (t('상관') >= 25) add('vsuit', 1, '상관 ' + r0(t('상관')) + '% — 말이 화근');
    if ((t('정관') >= 8 && t('편관') >= 8)) add('vsuit', 1, '관살혼잡');

    // ── 운에서 켜지는 해(앞으로 12년): 그 축의 십성이 세운 천간·지지에 오고, 일지·월지를 충·형하면 더 강하게
    var now = opt.now || Date.now(), Y0 = M.yearPillarAt ? M.yearPillarAt(now).sajuYear : new Date(now).getFullYear();
    var seun = []; try { seun = M.seunRange(ch, Y0, Y0 + 11) || []; } catch (e) { seun = []; }
    var dB = ch.pillars.day ? ch.pillars.day.b : -1, mB = ch.pillars.month ? ch.pillars.month.b : -1;
    var hit = function (b) { return (dB >= 0 && Math.abs(b - dB) === 6) || (mB >= 0 && Math.abs(b - mB) === 6); };

    var axes = AX.map(function (a) {
      var o = out[a.k] || { s: 0, why: [], use: 0 };
      var lv = o.s >= 5 ? 'high' : o.s >= 3 ? 'mid' : 'low';
      var years = lv === 'low' ? [] : seun.map(function (x) {
        var n = (a.trig.indexOf(x.stemTG) >= 0 ? 1 : 0) + (a.trig.indexOf(x.branchTG) >= 0 ? 1 : 0) + (hit(x.b) ? 1 : 0);
        return { y: x.year, gz: M.gzNameK ? M.gzNameK(x) : '', n: n, why: [x.stemTG, x.branchTG].filter(function (q, i, arr) { return a.trig.indexOf(q) >= 0 && arr.indexOf(q) === i; }).concat(hit(x.b) ? ['일지·월지 충'] : []) };
      }).filter(function (q) { return q.n >= 2; }).slice(0, 3);
      return { k: a.k, label: a.label, hurt: !!a.hurt, score: o.s, lv: lv, why: o.why, use: !!o.use, years: years };
    });
    return { version: VERSION, axes: axes, from: Y0, to: Y0 + 11 };
  }

  var esc0 = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var LV = { high: '강', mid: '중', low: '약' };
  function consultHtml(v, o) {
    if (!v) return ''; o = o || {}; var esc = o.esc || esc0;
    var rowOf = function (a) {
      var base = a.why.filter(function (w) { return !/제화$/.test(w); }), tame = a.why.filter(function (w) { return /제화$/.test(w); });
      var why = a.lv === 'low' ? (tame.length ? (base.length ? base.join(' · ') + ' · ' : '') + '다스리는 기운: ' + tame.map(function (w) { return w.replace(/ — 제화$/, ''); }).join('·') : (base.join(' · ') || '해당 신호 없음')) : a.why.join(' · ');
      var y = a.years.length ? '<span class="sv-s">' + (a.hurt ? '조심할 해: ' : '켜지는 해: ') + a.years.map(function (q) { return '<b>' + q.y + '</b>(' + esc(q.gz) + ' ' + esc(q.why.join('·')) + ')'; }).join(' · ') + '</span>' : '';
      var use = a.lv === 'low' ? '' : '<span class="sv-s sv-use">' + esc(USE[a.k]) + (a.hurt ? '' : a.use ? ' — 원국에 제화 신호 있음' : ' — 원국에 제화 신호 약함') + '</span>';
      return '<div class="sv-row sv-' + a.lv + '"><span class="sv-k"><em>' + (a.hurt ? '당하는 쪽' : '저지르는 쪽') + '</em>' + esc(a.label) + '<i>' + LV[a.lv] + '</i></span><span class="sv-v"><b>' + esc(BLUNT[a.k][a.lv]) + '</b><span class="sv-s">' + esc(why) + '</span>' + y + use + '</span></div>';
    };
    // 2026-12-16 카드 정리: 강·중(뚜렷한 신호)을 강 먼저 몰아 보이고, 약은 접어 둔다. 저지르는 쪽·당하는 쪽은 줄마다 작은 꼬리표로
    var on = v.axes.filter(function (a) { return a.lv !== 'low'; }).sort(function (p, q) { return (q.lv === 'high') - (p.lv === 'high') || q.score - p.score; }), off = v.axes.filter(function (a) { return a.lv === 'low'; });
    var rows = '<p class="sv-g">먼저 볼 신호 · ' + on.length + '</p>' + (on.length ? on.map(rowOf).join('') : '<p class="sv-none">뚜렷한 신호 없음 — 13가지 모두 약함</p>') +
      (off.length ? '<details class="sv-more"><summary>약한 항목 ' + off.length + '개 보기 (내가 저지르는 쪽·당하는 쪽)</summary>' + off.map(rowOf).join('') + '</details>' : '');
    return '<section class="card sv-card"><div class="card-h"><h2>어두운 내면 · 솔직 판정</h2><span class="note">상담자용 · 옛 명리 신호의 겹침 · ' + v.from + '~' + v.to + ' 세운</span></div>' + rows +
      '<p class="note">양인·괴강·백호·칠살·상관·편인·편재·겁재·도화·원진·귀문 등 옛 명리 신호가 겹친 정도입니다. 같은 기운이 제화되면 직업 재능으로 쓰이며, 실제 범죄·중독 여부를 판정하지 않습니다. 고객에게 그대로 전하지 말고 상담 참고로만 쓰세요.</p></section>';
  }
  var CSS = '.sv-card .sv-row{display:grid;grid-template-columns:132px 1fr;gap:10px;padding:8px 0;border-top:1px dashed var(--line,#ddd);font-size:14px;line-height:1.55}.sv-card .sv-k{font-weight:800}.sv-card .sv-k i{font-style:normal;margin-left:6px;padding:0 7px;border-radius:999px;font-size:11.5px;color:#fff;background:var(--ink-3,#888)}.sv-card .sv-high .sv-k i{background:var(--bad,#d2462f)}.sv-card .sv-mid .sv-k i{background:#d98a2b}.sv-card .sv-low .sv-k i{background:var(--good,#3f8f5a)}.sv-card .sv-s{display:block;color:var(--ink-3,#888);font-size:12.5px}.sv-card .sv-use{color:var(--ink-2,#666)}.sv-card .sv-g{margin:14px 0 2px;font-weight:900;font-size:13px;color:var(--seal,#b3402a)}.sv-card .sv-k em{display:block;font-style:normal;font-weight:700;font-size:11px;color:var(--ink-3,#999)}.sv-card .sv-none{margin:6px 0;color:var(--ink-3,#888);font-size:13px}.sv-card .sv-more{margin-top:12px;border-top:1px solid var(--line,#ddd);padding-top:6px}.sv-card .sv-more>summary{cursor:pointer;font-weight:800;font-size:13px;color:var(--ink-2,#666);padding:6px 0}';
  function injectCss() { try { var d = root.document; if (!d || d.getElementById('sv-style')) return; var s = d.createElement('style'); s.id = 'sv-style'; s.textContent = CSS; d.head.appendChild(s); } catch (e) { } }
  root.MantraShadow = { build: build, consultHtml: consultHtml, injectCss: injectCss, VERSION: VERSION, BLUNT: BLUNT };
})(typeof window !== 'undefined' ? window : globalThis);
