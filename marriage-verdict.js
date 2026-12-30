/* 결혼·독신·자녀 구조 판정(2026-12-16) — 만세력(상담자용, 명리 용어 그대로·솔직)과 상세풀이(고객용, 쉬운 말)가 같은 판정을 읽는다.
   계산은 새로 하지 않는다: 엔진(ch)과 SajuData(sd)의 십성 비율·천간/지지 위치·합충·신살·공망·대운을 규칙으로 읽기만 한다.
   남명 배우자성=재성(정재 우선)·자녀성=관성 / 여명 배우자성=관성(정관 우선)·자녀성=식상. 배우자궁=일지, 자녀궁=시주.
   보는 구조: 배우자성 부재·약함·과다(재다신약·관살태과)·혼잡(정편재·관살혼잡)·비겁 탈재(군겁쟁재·군비쟁부)·식상 극관(상관견관)·합거·일간합·
   배우자궁 충형원진해파·공망·일지 십성·고신/과숙/고란/음양차착·운에서 들어오는 배우자 기운 / 자녀성 부재·과다·도식(효신탈식)·상관견관·자녀궁 충형·공망·12운성.
   결혼 횟수·생활 모양·자녀 수·아들딸·적기는 옛 명리 방식의 경향으로만 말한다. 몸 상태·임신 가능 여부는 사주로 판단하지 않는다.
   만세력은 상담자용이라 판정을 솔직하게(consultHtml), 상세풀이는 쉬운 말로 '그렇다고 아예 ~ 못 한다는 뜻은 아니다'를 붙여 오해 없게(plainHtml). */
(function (root) {
  'use strict';
  var GRP = { 비견: '비겁', 겁재: '비겁', 식신: '식상', 상관: '식상', 편재: '재성', 정재: '재성', 편관: '관성', 정관: '관성', 편인: '인성', 정인: '인성' };
  var PIL = ['year', 'month', 'day', 'hour'], PIL_K = { year: '연주', month: '월주', day: '일주', hour: '시주', luck: '운' };
  var HIT = { 충: 3, 형: 2, 원진: 2, 해: 1, 파: 1 };
  var r0 = function (v) { return Math.round(+v || 0); };

  function tgCount(sd, list, opt) {   // 천간(일간 제외)·지지 본기·지장간에 그 십성이 몇 번 보이나
    var stems = 0, branches = 0, hidden = 0;
    PIL.forEach(function (p) {
      var x = sd.pillars && sd.pillars[p]; if (!x) return; if (p === 'hour' && opt && opt.noHour) return;
      if (p !== 'day' && list.indexOf(x.stemTG) >= 0) stems++;
      if (list.indexOf(x.branchTG) >= 0) branches++;
      (x.hidden || []).forEach(function (h) { if (list.indexOf(h.tg) >= 0) hidden++; });
    });
    return { stems: stems, branches: branches, hidden: hidden, any: stems + branches + hidden };
  }
  function stars(ch) { var o = {}; PIL.forEach(function (p) { ((ch.sinsal || {})[p] || []).forEach(function (s) { (o[s.name] = o[s.name] || []).push(p); }); }); return o; }


  /* ── 어떤 배우자·어떤 자녀(2026-12-16, 만세력 상담자용) — 배우자성·자녀성의 십성·오행, 일지·시주 십성·12운성·신살 ── */
  var EL = ['목', '화', '토', '금', '수'];
  var EL_SP = { '목': '곧고 계획적, 성장·교육 지향 — 자존심 셈', '화': '밝고 표현 큼, 말 많고 급함 — 뒤끝은 없음', '토': '듬직·느긋, 믿음직 — 고집 세고 변화 싫어함', '금': '결단·원칙·깔끔 — 차갑고 말이 날카로움', '수': '영리·유연, 눈치 빠름 — 속을 잘 안 보임' };
  var EL_KID = { '목': '곧게 자람 — 배우고 크는 힘', '화': '밝고 활발 — 표현·예능 끼', '토': '듬직·느긋 — 믿음직한 맏이형', '금': '야무지고 승부욕 — 원칙·운동', '수': '영리·눈치 — 속 깊고 생각 많음' };
  var STAR_SP = { '정재': '알뜰·성실·현실적, 살림 잘함 — 정 많지만 잔소리', '편재': '활달·사교적·돈 감각, 밖으로 도는 편 — 화끈하지만 씀씀이 큼', '정관': '점잖고 반듯함, 직장·체면 중시 — 믿음직하지만 무뚝뚝', '편관': '카리스마·추진력, 통제하려 함 — 듬직하지만 다혈질' };
  var STAR_KID = { '상관': '머리 회전 빠르고 말 잘함, 규칙에 반발·고집 셈', '식신': '온순하고 재주 많음, 먹고 노는 복 — 엄마 편', '편관': '기 세고 승부욕, 리더형 — 반항기 셈', '정관': '반듯한 모범생, 책임감 — 체면 중시' };
  var SEAT_SP = { '비견': '친구 같은 배우자 — 대등하지만 서로 안 짐', '겁재': '주도권·돈 문제로 다툼 — 배우자가 경쟁자', '식신': '편안하고 잘 챙겨 줌 — 먹고 노는 부부', '상관': '말이 거침·불평 많음 — 재주는 있음', '정재': '현실적 살림꾼 — 돈 관리 맡김', '편재': '활동적인 돈벌이형 — 집 밖 일이 많음', '정관': '반듯하고 체면 중시 — 나를 다잡음', '편관': '강하고 통제적 — 나를 누름·압박', '정인': '어머니 같은 돌봄 — 의지하게 됨', '편인': '독특·예민, 말이 적음 — 속 모를 사람' };
  var UN_SP = { '장생': '온화·성실, 건강함', '목욕': '멋 부리고 이성 인기 — 바람 살필 것', '관대': '자존심·꾸밈, 사회 활동 활발', '건록': '자립·능력 — 제 몫을 함', '제왕': '기 세고 주도함 — 내가 맞춰야 함', '쇠': '점잖고 차분 — 나이 차 있는 인연', '병': '여리고 건강 살필 것 — 돌봐야 함', '사': '조용·정적, 집에 있는 편', '묘': '알뜰·고지식, 집 지킴', '절': '변덕·인연 흔들림 — 늦게 맞는 짝', '태': '순수·의존적', '양': '보살핌 받는 형 — 나이 어린 인연' };
  var UN_KID = { '장생': '일찍 자립 — 잘 자람', '목욕': '꾸미기·이성에 일찍 눈뜸 — 사춘기 요란', '관대': '자존심 세고 사회성 좋음 — 일찍 나섬', '건록': '일찍 자립 — 제 밥벌이 스스로', '제왕': '기 세고 일찍 독립 — 부모 말 안 들음', '쇠': '순하고 늦되는 편', '병': '잔병 살필 것 — 오래 돌봄', '사': '조용·내성적 — 늦게 독립', '묘': '집에 오래 머묾 — 늦게 독립', '절': '부모와 떨어져 지내기 쉬움(유학·기숙)', '태': '여리고 의존적 — 오래 돌봄', '양': '보살핌 오래 받음 — 늦게 독립' };
  // 영추(靈樞) 「음양이십오인」 오형인 생김새·마음 — 상세풀이 배우자 인상(body-mind.js)과 같은 오행 고르기(groupEl), 여기는 상담자용이라 원문에 가깝게
  var LOOK25 = { '목': '피부 푸르스름, 얼굴 갸름·긴 편, 머리 작고 어깨·등 반듯, 키 곧고 늘씬, 손발 작음 (蒼色·小頭·長面·大肩背·直身·小手足)',
    '화': '혈색 붉음, 얼굴 뾰족·턱 좁음, 어깨·등 고르고 걸음 빠르며 몸을 흔들며 걸음 (赤色·銳面·小頭·好肩背髀腹·行搖)',
    '토': '누런 빛, 얼굴 둥글고 머리 큼, 배·허벅지 튼실, 살집 있고 걸음이 묵직 (黃色·圓面·大頭·大腹·美股脛·多肉·安地)',
    '금': '흰 피부, 얼굴 모나고 머리 작음, 어깨·등 작고 뼈대 가벼움, 몸가짐 날렵·깔끔 (白色·方面·小頭·小肩背·小腹·骨輕)',
    '수': '검은 빛, 얼굴 굴곡 있고 머리·턱 큼, 어깨 좁고 배 나옴, 허리 긴 편 (黑色·面不平·大頭·廉頤·小肩·大腹·長身)' };
  var MIND25 = { '목': '재주 있고 머리를 많이 씀, 힘은 적고 근심 많음 — 일에 매여 스스로 고됨 (有才·勞心·少力·多憂勞於事)',
    '화': '기운 넘치고 성급, 재물 가볍게 여김, 의심·걱정 많음, 일 보는 눈 밝음 (有氣·輕財·少信·多慮·見事明·急心)',
    '토': '마음 편안, 남 돕기 좋아함, 권세 다투지 않고 사람을 잘 따름 (安心·好利人·不喜權勢·善附人)',
    '금': '맑고 깔끔, 성급하나 겉은 고요, 속은 단단하고 사나움 — 다스리는 일에 맞음 (身淸廉·急心·靜悍·善爲吏)',
    '수': '두려움 없고 권위에 매이지 않음, 꾀 많고 남을 잘 속임 — 속을 안 보임 (不敬畏·善欺紿人)' };
  // 배우자 만남(어디서·나이 차·직업·집안)과 고부·장서 갈등 — 2026-12-16
  var MEET_TG = { '정관': '직장·일 관계', '편관': '직장·일·조직(군경·현장)', '정인': '소개·학교·윗사람 주선', '편인': '소개·종교·공부 모임', '식신': '취미·모임·맛집·활동 중', '상관': '모임·SNS·공연·활동 중', '정재': '일·거래 자리, 주변 소개', '편재': '사업·영업·바깥 활동 중', '비견': '친구·동료 소개', '겁재': '친구·동호회, 경쟁 자리' };
  var JOB_EL = { '목': '교육·출판·기획·디자인·복지', '화': '방송·IT·광고·미용·예술', '토': '부동산·건설·공무·중개·농업', '금': '금융·법·군경·의료·기계', '수': '무역·유통·연구·물류·요식' };
  var JOB_STAR = { '정관': '공직·대기업·관리직', '편관': '군경·현장 지휘·사업 리더', '정재': '회사원·재무·관리', '편재': '사업·영업·투자' };
  function meetOf(ch, sd, male, hourKnown, spEl, spStar) {
    var spList = male ? ['정재', '편재'] : ['정관', '편관'], P = ['year', 'month', 'day', 'hour'], d = sd.pillars.day || {};
    var stOf = function (p) { return (((ch.sinsal || {})[p]) || []).map(function (x) { return x.name; }); };
    var cell = function (p) { return (ch.cells && ch.cells[p]) || {}; };
    var where = [MEET_TG[d.branchTG] || ''].filter(Boolean);
    if (cell('day').sinsal12 === '역마살' || cell('month').sinsal12 === '역마살') where.push('여행·해외·이동 중');
    if (stOf('day').indexOf('도화살') >= 0 || stOf('hour').indexOf('도화살') >= 0 || cell('day').sinsal12 === '연살') where.push('술자리·모임·놀이');
    var at = P.filter(function (p) { var x = sd.pillars[p]; return x && (spList.indexOf(x.stemTG) >= 0 || (p === 'hour' && spList.indexOf(x.branchTG) >= 0)); });
    var atAll = P.filter(function (p) { var x = sd.pillars[p]; return x && p !== 'day' && (spList.indexOf(x.stemTG) >= 0 || spList.indexOf(x.branchTG) >= 0); });
    var un = d.unseong || '', age;
    if (at.indexOf('year') >= 0 || at.indexOf('month') >= 0) age = male ? '연상이거나 나이 차 있는 인연 쪽' : '나이 차 큰 연상 쪽';
    else if (at.indexOf('hour') >= 0) age = male ? '나이 차 큰 연하 쪽' : '연하·동갑 쪽';
    else age = '비슷한 또래 쪽';
    if (/쇠|병|사|묘/.test(un)) age += ' · 일지 ' + un + ' — 철든·나이 든 분위기';
    else if (/장생|양|태/.test(un)) age += ' · 일지 ' + un + ' — 어리고 순한 분위기';
    var job = (JOB_STAR[spStar] ? JOB_STAR[spStar] + ' · ' : '') + JOB_EL[spEl];
    var gi = (sd.groups && sd.groups['인성']) || 0;
    if (!male && /관/.test(spStar) && gi >= 15) job = '공직·교육·자격 직군(관인상생) · ' + job;
    var fam = [], famLv = 0;
    atAll.forEach(function (p) { if (stOf(p).some(function (n) { return /천을귀인|천덕귀인|월덕귀인/.test(n); })) { fam.push(({ year: '연주', month: '월주', day: '일주', hour: '시주' })[p] + ' 배우자성에 귀인 — 집안 배경 좋음'); famLv++; } });
    atAll.forEach(function (p) { if ((ch.relations || []).some(function (q) { return q.kind === 'branch' && q.type === '충' && (q.members || []).indexOf(p) >= 0; })) { fam.push('배우자성 자리 충 — 집안 사정 복잡'); famLv--; } if (cell(p).gongmang) { fam.push('배우자성 자리 공망 — 집안 덕 약함'); famLv--; } });
    fam = fam.filter(function (q, i) { return fam.indexOf(q) === i; });
    // 고부·장서
    var g = sd.groups || {}, tg = sd.tenGods || {}, weak = /약/.test((sd.strength || {}).band || ''), il = 0, iw = [];
    var md = (ch.relations || []).filter(function (q) { return q.kind === 'branch' && /^(충|형|원진)$/.test(q.type) && (q.members || []).indexOf('month') >= 0 && (q.members || []).indexOf('day') >= 0; });
    if (md.length) { il += 2; iw.push('월일 ' + md.map(function (q) { return q.type; }).join('·') + ' — 부모궁과 배우자궁이 부딪힘'); }
    var stemHas = function (t) { return ['year', 'month', 'hour'].some(function (p) { return sd.pillars[p] && sd.pillars[p].stemTG === t; }); };
    if (male) {
      if ((g['재성'] || 0) >= 25 && (g['인성'] || 0) >= 8) { il += 2; iw.push('재극인 — 아내(재성)가 어머니(인성)를 침'); }
      if ((stemHas('정재') || stemHas('편재')) && (stemHas('정인') || stemHas('편인'))) { il += 1; iw.push('재성·인성 모두 천간에 드러남'); }
      if ((g['인성'] || 0) >= 40) { il += 1; iw.push('인성 과다 — 어머니 입김 셈'); }
    } else {
      if ((g['재성'] || 0) >= 25) { il += 2; iw.push('재성(시어머니) ' + Math.round(g['재성']) + '% — 시댁 입김 셈'); }
      if (weak && (g['재성'] || 0) >= 20) { il += 1; iw.push('신약에 재성 — 시댁에 눌림'); }
      if ((g['인성'] || 0) >= 30 && (g['재성'] || 0) >= 15) { il += 1; iw.push('재성·인성 다툼 — 친정·시댁 사이 끼임'); }
    }
    var inlaw = { lv: il >= 4 ? 'high' : il >= 2 ? 'mid' : 'low', why: iw };
    return { where: where.slice(0, 3), age: age, job: job, family: fam.length ? fam.join(' · ') : '배우자 집안 신호 평이 — 집안 덕·부담 모두 보통', famLv: famLv, inlaw: inlaw };
  }
  function typesOf(ch, sd, male, hourKnown) {
    var tg = sd.tenGods || {}, g = sd.groups || {}, band = (sd.strength || {}).band || '', weak = /약/.test(band), strong = /강/.test(band);
    var el = sd.dayMaster && sd.dayMaster.elIdx >= 0 ? sd.dayMaster.elIdx : -1; if (el < 0) return null;
    var ge = sd.groupEl || {}, okEl = function (x) { return EL.indexOf(x) >= 0 ? x : ''; };
    var spEl = okEl(ge[male ? '재성' : '관성']) || EL[male ? (el + 2) % 5 : (el + 3) % 5], kidEl = okEl(ge[male ? '관성' : '식상']) || EL[male ? (el + 3) % 5 : (el + 1) % 5];
    var stOf = function (p) { return (((ch.sinsal || {})[p]) || []).map(function (x) { return x.name; }); };
    var main = male ? '정재' : '정관', side = male ? '편재' : '편관';
    var shown = function (n) { return ['year', 'month', 'hour'].some(function (p) { return sd.pillars[p] && sd.pillars[p].stemTG === n; }); };
    var spStar = (+tg[main] || 0) + (shown(main) ? 8 : 0) >= (+tg[side] || 0) + (shown(side) ? 8 : 0) ? main : side;
    var spV = +g[male ? '재성' : '관성'] || 0, d = sd.pillars.day || {};
    var spouse = {
      look: LOOK25[spEl], mind: MIND25[spEl], star: spV < 3 ? '' : spStar, starTxt: spV < 3 ? '배우자성이 약해 일지(배우자궁)로 봄' : STAR_SP[spStar], el: spEl, elTxt: EL_SP[spEl],
      seat: d.branchTG, seatTxt: SEAT_SP[d.branchTG] || '', un: d.unseong, unTxt: UN_SP[d.unseong] || '',
      power: spV >= 25 && !weak ? '능력 있는 배우자 — 배우자 덕 있음' : spV >= 30 && weak ? '배우자가 나보다 셈 — 덕은 있으나 휘둘림' : spV < 8 ? '배우자 덕 약함 — 내가 끌고 가는 결혼' : '배우자 능력 보통 — 둘이 함께 버는 구조'
    };
    var kidList = male ? ['편관', '정관'] : ['상관', '식신'];   // [아들, 딸]
    var seen = function (n) { if ((+tg[n] || 0) >= 3) return true; return ['year', 'month', 'day', 'hour'].some(function (p) { var x = sd.pillars[p]; return x && (x.stemTG === n || x.branchTG === n || (x.hidden || []).some(function (h) { return h.tg === n; })); }); };
    var son = { tg: kidList[0], on: seen(kidList[0]) }, dau = { tg: kidList[1], on: seen(kidList[1]) };
    son.txt = son.on ? STAR_KID[son.tg] + ' · ' + EL_KID[kidEl] : '아들 인연 엷음 — 원국에 ' + son.tg + ' 없음';
    dau.txt = dau.on ? STAR_KID[dau.tg] + ' · ' + EL_KID[kidEl] : '딸 인연 엷음 — 원국에 ' + dau.tg + ' 없음';
    var kV = +g[male ? '관성' : '식상'] || 0, h = sd.pillars.hour || null;
    var talent = [], care = [];
    if (hourKnown && h) {
      var hs = stOf('hour'), s12 = (ch.cells && ch.cells.hour && ch.cells.hour.sinsal12) || '';
      if (hs.indexOf('문창귀인') >= 0 || hs.indexOf('학당귀인') >= 0) talent.push('공부·글(문창·학당)');
      if (s12 === '화개살' || hs.indexOf('화개살') >= 0) talent.push('예술·종교·연구(화개)');
      if (s12 === '역마살') talent.push('해외·이동·유학(역마)');
      if (hs.indexOf('현침살') >= 0) talent.push('손재주·의료·기술(현침)');
      if (hs.some(function (n) { return /천을귀인|천덕귀인|월덕귀인/.test(n); })) talent.push('귀인 도움 받음(천을·천덕·월덕)');
      if (ch.cells && ch.cells.hour && ch.cells.hour.gongmang) care.push('자녀궁 공망 — 자녀 덕 늦음·떨어져 지냄');
      if ((ch.relations || []).some(function (q) { return q.kind === 'branch' && q.type === '충' && (q.members || []).indexOf('hour') >= 0; })) care.push('자녀궁 충 — 크게 부딪히는 시기 있음');
      ['백호대살', '양인살', '괴강살'].forEach(function (n) { if (hs.indexOf(n) >= 0) care.push('시주 ' + n.replace('살', '') + ' — 기질 세고 다칠 일 조심'); });
    }
    if (!talent.length) talent.push(kidEl === '화' ? '표현·예능' : kidEl === '수' ? '공부·분석' : kidEl === '금' ? '운동·기술' : kidEl === '목' ? '교육·기획' : '관리·살림') ;
    var rel = male
      ? (strong && kV >= 10 ? '자녀가 나를 다잡아 줌 — 자녀 덕 있음' : weak && kV >= 25 ? '자녀에게 눌림 — 휘둘리고 속 썩음' : '자녀와 거리 적당 — 서로 간섭 적음')
      : (strong && kV >= 10 ? '자녀가 내 숨통 — 자녀가 효도·도움' : weak && kV >= 25 ? '자녀에게 기운 뺏김 — 돌봄 부담·속 썩음' : '자녀와 거리 적당 — 서로 간섭 적음');
    spouse.meet = meetOf(ch, sd, male, hourKnown, spEl, spV < 3 ? '' : spStar);
    return { spouse: spouse, kid: { son: son, dau: dau, el: kidEl, look: LOOK25[kidEl], mind: MIND25[kidEl], talent: talent, rel: rel, indep: hourKnown && h ? (UN_KID[h.unseong] || '') : '', indepUn: hourKnown && h ? h.unseong : '', care: care } };
  }
  function build(M, ch, sd, opt) {
    if (!ch || !sd || !sd.groups) return null;
    opt = opt || {};
    var male = sd.gender === 'M', g = sd.groups, tg = sd.tenGods || {}, band = (sd.strength || {}).band || '중화';
    var hourKnown = !!(sd.birth && sd.birth.hourKnown && sd.pillars.hour);
    var sp = male ? { grp: '재성', main: '정재', side: '편재' } : { grp: '관성', main: '정관', side: '편관' };
    var kid = male ? { grp: '관성', list: ['정관', '편관'] } : { grp: '식상', list: ['식신', '상관'] };
    var spList = [sp.main, sp.side], spV = g[sp.grp] || 0, seen = tgCount(sd, spList), st = stars(ch);
    var rel = ch.relations || [], day = sd.pillars.day, nowY = sd.nowYear || new Date().getFullYear();
    var age = nowY - ((sd.birth && sd.birth.solarY) || nowY);
    var M_ = [], K_ = [];   // 결혼 쪽 근거, 자녀 쪽 근거: {k, term, plain, blunt, m(결혼+), a(독신+), re(여러 인연+)}
    var add = function (arr, o) { arr.push(o); };

    /* ── 배우자성 양 ── */
    if (!seen.any && spV < 3) add(M_, { k: 'none', term: (male ? '무재(無財)' : '무관(無官)') + ' — 원국에 배우자성이 지장간까지 없음', plain: '가만히 있어도 인연이 찾아오는 편은 아니에요. 소개든 모임이든 내가 나서야 만나져요. 만날 기회가 오는 해를 놓치지 않는 게 중요해요.', blunt: '배우자성이 원국에 없다. 운에서 들어오지 않으면 결혼 인연이 잘 맺히지 않는다.', m: -26, a: 24 });
    else if (spV < 8) add(M_, { k: 'weak', term: sp.grp + ' 약함(' + r0(spV) + '%)' + (seen.stems ? '' : ' · 천간에 드러나지 않음'), plain: '마음 가는 사람이 자주 나타나지는 않아요. 나타나도 내가 먼저 연락하지 않으면 흐지부지되기 쉬워요.', blunt: '배우자성이 약하다. 인연이 늦게 오거나 약하게 왔다 간다.', m: -14, a: 12 });
    else if (spV >= 40) {
      if (male) add(M_, { k: 'over', term: '재다' + (band === '신약' ? '신약(財多身弱)' : '(財多)') + ' — 재성 ' + r0(spV) + '%', plain: '이성에게 인기가 있고 주변에 사람이 끊이지 않아요. 대신 한 사람에게 마음을 붙이기 어려워요. 관계에 끌려다니다 지치기도 쉬워요.', blunt: '재성 과다' + (band === '신약' ? '에 신약이라 처를 감당하지 못한다. 인연은 많으나 오래 붙들기 어렵다.' : '. 인연이 많아 한 사람에 정착하기 어렵다.'), m: band === '신약' ? -10 : -4, a: 4, re: 14 });
      else add(M_, { k: 'over', term: '관살태과(官殺太過) — 관성 ' + r0(spV) + '%', plain: '다가오는 남자가 많은 사주예요. 그런데 나를 휘두르려는 사람도 섞여 있어요. 좋은 사람을 고르는 눈이 중요해요.', blunt: '관성 과다. 남편 자리가 무겁고 압박이 되며 인연이 여러 번 바뀌기 쉽다.', m: -8, a: 6, re: 14 });
    } else add(M_, { k: 'ok', term: sp.grp + ' ' + r0(spV) + '% — 적정', plain: '결혼할 만한 사람을 만날 기회는 충분히 있는 사주예요.', blunt: '배우자성 적정. 인연 자체는 있다.', m: 8, a: -6 });

    /* ── 혼잡 ── */
    var mainV = tg[sp.main] || 0, sideV = tg[sp.side] || 0, mainS = tgCount(sd, [sp.main]).stems, sideS = tgCount(sd, [sp.side]).stems;
    if ((mainS && sideS) || (mainV >= 8 && sideV >= 8)) add(M_, male
      ? { k: 'mix', term: '정편재 혼잡 — 정재 ' + r0(mainV) + '%·편재 ' + r0(sideV) + '%' + (mainS && sideS ? ' 모두 투간' : ''), plain: '진지하게 만날 사람과 가볍게 끌리는 사람이 함께 나타나요. 한 사람을 정해 두고도 다른 데 마음이 흔들리는 시기가 와요.', blunt: '정편재 혼잡. 처와 다른 여자 인연이 겹치기 쉽고, 재혼·이중 관계 경향이 있다.', m: -6, re: 18 }
      : { k: 'mix', term: '관살혼잡(官殺混雜) — 정관 ' + r0(mainV) + '%·편관 ' + r0(sideV) + '%' + (mainS && sideS ? ' 모두 투간' : ''), plain: '편안한 사람과 강하게 끌리는 사람이 함께 나타나요. 둘 사이에서 고민하는 시기가 오고, 첫 인연이 끝까지 가지 않을 수도 있어요.', blunt: '관살혼잡. 남자 인연이 겹치고 재혼 경향이 있다.', m: -6, re: 18 });

    /* ── 비겁 탈재 / 식상 극관 ── */
    var bi = g['비겁'] || 0, sik = g['식상'] || 0, ins = g['인성'] || 0;
    if (male && bi >= 35 && spV <= 15) add(M_, { k: 'rob', term: '군겁쟁재(群劫爭財) — 비겁 ' + r0(bi) + '%·재성 ' + r0(spV) + '%', plain: '내 사람을 두고 경쟁하는 사람이 생기기 쉬운 사주예요. 친구·동료가 관계에 끼어들거나, 돈 문제가 관계를 갈라놓을 수 있어요.', blunt: '군겁쟁재. 처를 형제·친구에게 빼앗기거나 돈 문제로 처와 갈라서기 쉽다.', m: -12, a: 10, re: 6 });
    if (!male && bi >= 40 && spV <= 15) add(M_, { k: 'rob', term: '군비쟁부(群比爭夫) — 비겁 ' + r0(bi) + '%·관성 ' + r0(spV) + '%', plain: '혼자서도 잘 사는 사람이에요. 누구에게 기대지 않아도 살아지니, 굳이 결혼을 서두르지 않게 돼요.', blunt: '군비쟁부. 남편 자리를 다른 여자와 나누는 구조, 혼자 사는 쪽으로 기운다.', m: -12, a: 14, re: 6 });
    if (!male && sik >= 30 && spV <= 15) add(M_, { k: 'cut', term: '상관견관(傷官見官) — 식상 ' + r0(sik) + '%·관성 ' + r0(spV) + '%', plain: '할 말은 하고, 자존심도 센 편이에요. 상대의 부족한 점이 너무 잘 보여서, 웬만한 사람은 성에 안 차요.', blunt: '상관견관. 남편을 치는 구조라 결혼이 늦거나 깨지기 쉽다.', m: -12, a: 10, re: 8 });
    if (male && ins >= 40 && sik <= 10 && spV <= 15) add(M_, { k: 'mom', term: '인성 과다·재성 약 — 인성 ' + r0(ins) + '%', plain: '보살핌을 받는 데는 익숙한데, 먼저 다가가 연애를 시작하는 건 서툴러요. 생각만 하다가 때를 놓치기 쉬워요.', blunt: '인성 과다에 재성 약. 모친 영향이 크고 처를 들이는 데 소극적이다.', m: -8, a: 8 });

    /* ── 합: 일간합(배우자 인연 강) · 합거(배우자성이 다른 곳에 묶임) ── */
    rel.filter(function (r) { return r.kind === 'stem' && r.type === '천간합'; }).forEach(function (r) {
      var ms = r.members || [], other = ms.filter(function (p) { return p !== 'day'; });
      var spIn = other.filter(function (p) { return sd.pillars[p] && spList.indexOf(sd.pillars[p].stemTG) >= 0; });
      if (ms.indexOf('day') >= 0 && spIn.length) add(M_, { k: 'dayhap', term: '일간과 배우자성 천간합(' + (r.name || '') + ') — ' + spIn.map(function (p) { return PIL_K[p]; }).join('·'), plain: '짝이 될 사람을 만나면 마음이 빨리 붙어요. 한번 붙은 정은 오래가고요.', blunt: '일간이 배우자성과 합한다. 배우자 인연이 강하다.', m: 12, a: -10 });
      else if (ms.indexOf('day') < 0 && spIn.length) add(M_, { k: 'hapgo', term: '배우자성 합거(' + (r.name || '') + ') — ' + ms.map(function (p) { return PIL_K[p]; }).join('·'), plain: '인연이 자꾸 엇갈리는 편이에요. 좋은 사람은 이미 짝이 있거나, 마음 가는 사람이 쉽게 손에 잡히지 않아요.', blunt: '배우자성이 합거된다. 내 사람이 남에게 묶여 있는 형국, 인연이 엇갈린다.', m: -10, a: 8, re: 4 });
    });

    /* ── 배우자궁(일지) ── */
    var dHits = rel.filter(function (r) { return r.kind === 'branch' && HIT[r.type] && (r.members || []).indexOf('day') >= 0; });
    var dHit = dHits.reduce(function (s, r) { return s + HIT[r.type]; }, 0);
    if (dHit >= 3) add(M_, { k: 'palace', term: '배우자궁 ' + dHits.map(function (r) { return r.name || r.type; }).join('·'), plain: '결혼하면 이사나 일 문제로 사는 모습이 자주 바뀌기 쉬워요. 그때마다 부부 사이도 같이 흔들려요. 늦게 결혼할수록 덜 흔들려요.', blunt: '배우자궁이 충·형을 맞는다. 부부 자리가 불안하고 이별·재혼 경향이 있다. 만혼이 낫다.', m: -12, a: 6, re: 14 });
    else if (dHit) add(M_, { k: 'palace', term: '배우자궁 ' + dHits.map(function (r) { return r.name || r.type; }).join('·'), plain: '큰 싸움보다는, 같이 살면서 작은 서운함이 쌓이기 쉬워요.', blunt: '배우자궁에 약한 형·해·원진. 부부 사이 잔갈등.', m: -5, re: 4 });
    var cd = ch.cells && ch.cells.day;
    if (cd && cd.gongmangY) add(M_, { k: 'void', term: '배우자궁 공망(연지 기준)', plain: '곁에 사람이 있어도 마음 한쪽이 허전할 때가 많아요. 상대가 다 채워 주길 바라면 실망도 커져요.', blunt: '일지 공망. 배우자 덕이 약하고 마음이 겉돈다.', m: -8, a: 8 });
    var dTG = day.branchTG;
    if (spList.indexOf(dTG) >= 0) add(M_, { k: 'seat', term: '일지에 배우자성(' + dTG + ') — 배우자궁에 배우자성이 앉음', plain: '짝이 될 인연이 분명한 편이에요. 결혼하면 배우자가 내 생활의 중심이 돼요.', blunt: '일지에 배우자성. 배우자 인연이 분명하다.', m: 10, a: -8 });
    else if ((male && (dTG === '겁재' || dTG === '비견')) || (!male && (dTG === '상관' || dTG === '겁재'))) add(M_, { k: 'seat', term: '일지 ' + dTG + ' — 배우자궁에 배우자성을 치는 십성', plain: '가까워질수록 고집이 세지고 말이 날카로워져요. 그러다 서로 양보를 안 하게 돼요.', blunt: '일지 ' + dTG + '. 배우자 자리를 스스로 깎는다.', m: -6, a: 4, re: 6 });

    /* ── 신살 ── */
    var lone = ['고신살', '과숙살', '고란살', '음양차착살'].filter(function (n) { return st[n]; });
    if (lone.length) {
      var onDay = lone.some(function (n) { return st[n].indexOf('day') >= 0; });
      add(M_, { k: 'lone', term: lone.map(function (n) { return n + '(' + st[n].map(function (p) { return PIL_K[p]; }).join('·') + ')'; }).join(' · '), plain: '혼자 있는 시간이 편한 사람이에요. 외롭다고 하면서도, 막상 누가 생활에 들어오면 답답해해요.', blunt: (onDay ? '배우자궁에 ' : '') + lone.join('·') + '. 홀로 지내는 기운, 독신·만혼 경향.', m: onDay ? -10 : -2, a: onDay ? 14 : 4 });
    }

    /* ── 운에서 들어오는 배우자 기운(대운) ── */
    var spRole = (sd.usefulElements || {}).roles || {}, dayEl = sd.dayMaster ? sd.dayMaster.elIdx : -1;
    var dw = (sd.daewoon || []).filter(function (d) { return d.endYear > nowY && d.startAge <= 60; }).map(function (d) {
      var s = spList.indexOf(d.stemTG) >= 0, b = spList.indexOf(d.branchTG) >= 0;
      var hap = (d.relations || []).some(function (r) { return (r.members || []).indexOf('day') >= 0 && (r.members || []).indexOf('luck') >= 0 && /합/.test(r.type); });
      var el = EL[male ? (dayEl + 2) % 5 : (dayEl + 3) % 5];   // 배우자성 오행
      return { y0: Math.max(d.startYear, nowY), y1: d.endYear - 1, a0: d.startAge, gz: d.ganzhi, star: s || b, hap: hap, on: s || b || hap, care: (s || b) && spRole[el] === '기신' };
    });
    var win = dw.filter(function (d) { return d.on; });
    if (dw.length && !win.length) add(M_, { k: 'luck', term: '남은 대운(60세까지)에 배우자성·일지합 없음', plain: '앞으로도 결혼이 저절로 이루어질 만한 시기는 뚜렷하지 않아요. 기다리기만 하면 그대로 지나가요.', blunt: '남은 대운에 배우자성이 오지 않는다. 혼자 사는 쪽으로 기운다.', m: -12, a: 14 });
    else if (win.length) add(M_, { k: 'luck', term: '배우자 기운이 드는 대운: ' + win.map(function (d) { return d.gz + '(' + d.y0 + '~' + d.y1 + (d.star ? ' 배우자성' : '') + (d.care ? '(기신·주의)' : '') + (d.hap ? ' 일지합' : '') + ')'; }).join(', '), plain: '앞으로 ' + win[0].y0 + '년부터 ' + win[0].y1 + '년 사이에 결혼할 만한 사람을 만나기 쉬워요. 결혼을 생각한다면 이때가 기회예요.' + (win[0].care ? ' 다만 이 시기의 인연은 부담도 같이 데려오기 쉬우니 골라 만나세요.' : ''), blunt: '배우자 운 대운 ' + win[0].gz + '(' + win[0].y0 + '~' + win[0].y1 + '). 이 구간을 놓치면 다음 기회가 멀다.', m: 8, a: -6 });

    /* ── 결혼 판정 ── */
    var mScore = 64, aScore = 28, reScore = 0;
    M_.forEach(function (x) { mScore += x.m || 0; aScore += x.a || 0; reScore += x.re || 0; });
    mScore = Math.max(5, Math.min(95, mScore)); aScore = Math.max(5, Math.min(95, aScore));
    var mLv = mScore >= 66 ? 'high' : mScore >= 42 ? 'mid' : 'low', aLv = aScore >= 50 ? 'high' : aScore >= 34 ? 'mid' : 'low', reLv = reScore >= 28 ? 'high' : reScore >= 14 ? 'mid' : 'low';

    /* ── 자녀 ── */
    var kV = g[kid.grp] || 0, kSeen = tgCount(sd, kid.list);
    if (!kSeen.any && kV < 3) add(K_, { k: 'none', term: '자녀성(' + kid.grp + ') 원국에 없음', plain: '아이가 늦게 찾아오거나, 아이 없이 살게 되기 쉬운 편이에요.', blunt: '자녀성이 없다. 무자식이거나 늦게 얻는다.', v: -26 });
    else if (kV < 8) add(K_, { k: 'weak', term: '자녀성(' + kid.grp + ') 약함 ' + r0(kV) + '%', plain: '자녀 인연이 조금 약한 편이에요. 아이를 바란다면 늦지 않게 계획을 세우는 게 좋아요.', blunt: '자녀성이 약하다. 자녀가 적거나 늦다.', v: -12 });
    else if (kV >= 40) add(K_, { k: 'over', term: '자녀성 과다 ' + r0(kV) + '%', plain: '자녀 인연은 넉넉해요. 다만 아이에게 온 힘을 쏟다가 내 몸과 생활이 먼저 지칠 수 있어요.', blunt: '자녀성 과다. 자식 때문에 고생하거나 자식에게 기운을 빼앗긴다.', v: -2 });
    else add(K_, { k: 'ok', term: '자녀성(' + kid.grp + ') ' + r0(kV) + '% 적정', plain: '자녀 인연이 약한 사주는 아니에요.', blunt: '자녀성 적정. 자녀 인연이 있다.', v: 10 });
    if (!male && (tg['편인'] || 0) >= 20 && sik <= 15) add(K_, { k: 'dosik', term: '도식(倒食)·효신탈식 — 편인 ' + r0(tg['편인']) + '%·식상 ' + r0(sik) + '%', plain: '생각과 걱정이 앞서서 아이를 가질지 말지 자꾸 미루게 돼요. 때를 정해 두지 않으면 시기를 놓치기 쉬워요.', blunt: '편인이 식신을 친다(도식). 자녀 인연이 약하고 늦다.', v: -14 });
    if (male && sik >= 30 && kV <= 15) add(K_, { k: 'cut', term: '상관견관 — 식상 ' + r0(sik) + '%·관성 ' + r0(kV) + '%', plain: '자유롭게 살고 싶은 마음이 커서, 아이를 책임지는 생활이 부담스러울 수 있어요. 아이 문제는 미루면 미룰수록 멀어져요.', blunt: '상관이 관(자녀성)을 친다. 자녀 인연이 약하다.', v: -12 });
    if (hourKnown) {
      var hp = sd.pillars.hour, inHour = [hp.stemTG, hp.branchTG].some(function (t) { return kid.list.indexOf(t) >= 0; });
      if (inHour) add(K_, { k: 'seat', term: '자녀궁(시주)에 자녀성 ' + [hp.stemTG, hp.branchTG].filter(function (t) { return kid.list.indexOf(t) >= 0; }).join('·'), plain: '아이와의 인연이 분명한 편이에요. 부모와 자식 사이의 정도 깊어지기 쉬워요.', blunt: '시주에 자녀성. 자녀 인연이 뚜렷하다.', v: 12 });
      var hHits = rel.filter(function (r) { return r.kind === 'branch' && HIT[r.type] && (r.members || []).indexOf('hour') >= 0; }), hHit = hHits.reduce(function (s, r) { return s + HIT[r.type]; }, 0);
      if (hHit >= 3) add(K_, { k: 'palace', term: '자녀궁 ' + hHits.map(function (r) { return r.name || r.type; }).join('·'), plain: '아이가 생기는 때가 생각보다 늦어질 수 있어요. 아이가 있다면 떨어져 지내는 시간이 생기기 쉬워요.', blunt: '시주 충·형. 자녀 인연이 늦거나 자녀와 떨어진다.', v: -10 });
      var ch_ = ch.cells && ch.cells.hour;
      if (ch_ && ch_.gongmang) add(K_, { k: 'void', term: '자녀궁 공망(일주 기준)', plain: '자녀 소식이 바라는 때보다 늦게 오기 쉬워요. 조급해하면 부부가 먼저 지쳐요.', blunt: '시지 공망. 자녀 덕이 약하고 늦다.', v: -10 });
      if (/^(사|묘|절)$/.test(hp.unseong || '')) add(K_, { k: 'stage', term: '자녀궁 12운성 ' + hp.unseong, plain: '아이 문제를 서두르지 않는 편이에요. 그러다 때를 놓치지 않게만 챙기세요.', blunt: '시주 ' + hp.unseong + '. 자녀 자리의 힘이 약하다.', v: -5 });
    }
    var kw = (sd.daewoon || []).filter(function (d) { return d.endYear > nowY && d.startAge <= 45; }).filter(function (d) { return kid.list.indexOf(d.stemTG) >= 0 || kid.list.indexOf(d.branchTG) >= 0; }).map(function (d) { return { gz: d.ganzhi, y0: Math.max(d.startYear, nowY), y1: d.endYear - 1 }; });
    if (kw.length) add(K_, { k: 'luck', term: '자녀성 대운: ' + kw.map(function (d) { return d.gz + '(' + d.y0 + '~' + d.y1 + ')'; }).join(', '), plain: kw[0].y0 + '년부터 ' + kw[0].y1 + '년 사이에 아이와 인연이 닿기 쉬워요. 아이를 바란다면 이때가 기회예요.', blunt: '자녀 운 대운 ' + kw[0].gz + '(' + kw[0].y0 + '~' + kw[0].y1 + ').', v: 8 });
    var kScore = 60; K_.forEach(function (x) { kScore += x.v || 0; }); kScore = Math.max(5, Math.min(95, kScore));
    var kLv = kScore >= 62 ? 'high' : kScore >= 44 ? 'mid' : 'low';

    /* ── 결혼 횟수(옛 명리 방식의 경향) ── */
    var times = mLv === 'low' ? (reLv === 'high' ? '0~2' : '0~1') : reLv === 'high' ? '2+' : reLv === 'mid' ? '1~2' : '1';

    /* ── 결혼하기 좋은 해: 세운에 배우자성·일지 육합, 배우자 대운 안이면 더 ── */
    var dB = ch.cells && ch.cells.day ? ch.cells.day.branch : -1, hB = ch.cells && ch.cells.hour ? ch.cells.hour.branch : -1, by = (sd.birth && sd.birth.solarY) || nowY;
    var inWin = function (y, arr) { return arr.some(function (d) { return y >= d.y0 && y <= d.y1; }); };
    /* 2026-12-30 조건부 가감 — 여명 상관: 관성 과다(30%↑), 또는 신강인데 반듯한 정관이 없으면 결혼에 보태고, 그 밖에 정관이 있으면 상관견관으로 깎는다.
       남명: 관성운은 배우자 신호와 함께일 때(신약 제외) 가산, 비겁 감점은 식상 통관이면 덜고, 재다신약의 재성운은 덜 쳐준다.
       남녀 공통: 용신 오행 해는 배우자 신호가 있을 때만 가산. 충·탈재·견관이 있는 해에는 가산하지 않는다. */
    var hasJg = (tg['정관'] || 0) >= 8 || tgCount(sd, ['정관']).stems > 0;
    var sangOk = !male && ((g['관성'] || 0) >= 30 || (/강/.test(band) && !hasJg));
    var siksinOk = !male && (tg['편관'] || 0) >= 20;   // 센 편관을 식신이 다스리는 사주(식신제살)
    var cutTG = male ? ['겁재', '비견'] : (!sangOk && hasJg ? ['상관'] : []);
    var cutW = male && (g['식상'] || 0) >= 15 ? 2 : 3;
    var jaeda = male && band === '신약' && (g['재성'] || 0) >= 30;
    var yongEl = (sd.usefulElements || {}).yong || '';
    var BR_EL = ['수', '토', '목', '목', '토', '화', '화', '토', '금', '금', '토', '수'];
    var careOf = function (x) {   // 그 해에 들어오는 배우자성의 오행이 기신
      return (spList.indexOf(x.stemTG) >= 0 && spRole[EL[Math.floor(x.s / 2)]] === '기신') || (spList.indexOf(x.branchTG) >= 0 && spRole[BR_EL[x.b]] === '기신');
    };
    var wedScore = function (x) {
      var st = spList.indexOf(x.stemTG) >= 0, br = spList.indexOf(x.branchTG) >= 0;
      var hap = dB >= 0 && (x.b + dB) % 12 === 1, chung = dB >= 0 && Math.abs(x.b - dB) === 6, cut = cutTG.indexOf(x.stemTG) >= 0;
      var sig = st || br || hap, s = (st ? 2 : 0) + (br ? 1 : 0) + (hap ? 2 : 0) - (chung ? 3 : 0) - (cut ? cutW : 0) - (jaeda && (st || br) ? 1 : 0);
      if (!chung && !cut) {
        if (sangOk && x.stemTG === '상관') s += 1;
        if (siksinOk && x.stemTG === '식신') s += 1;
        if (male && sig && !/약/.test(band) && (kid.list.indexOf(x.stemTG) >= 0 || kid.list.indexOf(x.branchTG) >= 0)) s += 1;
        if (sig && yongEl && (EL[Math.floor(x.s / 2)] === yongEl || BR_EL[x.b] === yongEl)) s += 1;
      }
      return s;
    };
    var seun = []; try { seun = M.seunRange(ch, nowY, Math.min(by + 55, nowY + 20)) || []; } catch (er) { }
    var marryYears = [];
    if (age <= 55) seun.forEach(function (x) {
      var s = wedScore(x) + (inWin(x.year, win) ? 1 : 0);
      marryYears.push({ y: x.year, s: s, age: x.year - by, care: careOf(x) });
    });
    (function () { // 배우자 대운이 지금 열려 있으면 그 안에서 가장 나은 해를 하나는 꼭 넣는다('이때가 기회'와 해 목록이 어긋나지 않게)
      var all = marryYears, pick = all.filter(function (x) { return x.s >= 3; });
      if (win.length) { var w0 = win[0], inW = all.filter(function (x) { return x.y >= w0.y0 && x.y <= w0.y1 && x.s >= 1; }).sort(function (a, b) { return b.s - a.s || a.y - b.y; })[0];
        if (inW && !pick.some(function (x) { return x.y >= w0.y0 && x.y <= w0.y1; })) pick.push(inW); }
      marryYears = pick.sort(function (a, b) { return a.y - b.y; }).slice(0, 3); })();

    /* ── 자녀 수·아들딸(옛 명리 방식: 남명 편관=아들·정관=딸 / 여명 상관=아들·식신=딸) ── */
    var sonTG = male ? '편관' : '상관', dauTG = male ? '정관' : '식신', sonV = tg[sonTG] || 0, dauV = tg[dauTG] || 0;
    var kids = kLv === 'low' ? '0~1' : kLv === 'high' && kV >= 25 ? '2~3' : kLv === 'high' ? '1~2' : '1~2';
    var sex = sonV + dauV < 3 ? 'none' : sonV > dauV * 1.5 ? 'son' : dauV > sonV * 1.5 ? 'dau' : 'both';
    var kidYears = [];
    if (age <= 45) seun.filter(function (x) { return x.year - by <= 45; }).forEach(function (x) {
      var s = 0, who = ''; if (kid.list.indexOf(x.stemTG) >= 0) { s += 2; who = x.stemTG; } if (kid.list.indexOf(x.branchTG) >= 0) { s += 1; who = who || x.branchTG; }
      if (hourKnown && hB >= 0 && (x.b + hB) % 12 === 1) s += 1; if (inWin(x.year, kw)) s += 1;
      if (s >= 2) kidYears.push({ y: x.year, age: x.year - by, sex: who === sonTG ? 'son' : who === dauTG ? 'dau' : '' });
    });
    kidYears = kidYears.slice(0, 3);
    // 자녀 쪽 조심할 해: 세운이 자녀궁(시지)을 충하거나, 자녀성을 치는 기운(남 상관→관성 · 여 편인→식신)이 천간에 오는 해(앞으로 12년)
    var kidBad = [], kidCut = male ? '상관' : '편인';
    seun.filter(function (x) { return x.year <= nowY + 11; }).forEach(function (x) {
      var w = []; if (hourKnown && hB >= 0 && Math.abs(x.b - hB) === 6) w.push('자녀궁 충'); if (x.stemTG === kidCut) w.push(kidCut);
      if (w.length && !kidYears.some(function (k) { return k.y === x.year; })) kidBad.push({ y: x.year, age: x.year - by, why: w });
    });
    kidBad = kidBad.slice(0, 4);

    /* ── 혼자 살게 되면 / 쓰지 않은 기운이 가는 곳 ── */
    var dom = sd.dominantGroup, hourGrp = hourKnown ? GRP[sd.pillars.hour.stemTG] || GRP[sd.pillars.hour.branchTG] : '';
    /* ── 아랫사람·후배(식상 + 시주) ── */
    var hRel = hourKnown ? rel.filter(function (r) { return r.kind === 'branch' && HIT[r.type] && (r.members || []).indexOf('hour') >= 0; }) : [];
    var under = sik >= 25 ? 'high' : sik >= 8 ? 'mid' : 'low';
    if (hRel.some(function (r) { return r.type === '충'; }) && under === 'high') under = 'mid';

    /* ── 바람기(2026-12-16, 만세력 상담자용 전용 — 상세풀이·고객 화면에는 내지 않는다) ──
       본인: 도화·홍염·함지(일주 목욕)·일지 자오묘유, 배우자성 혼잡·과다(남 편재 / 여 편관·상관), 일간·일지 쟁합, 배우자성 여러 곳 투간.
       배우자 쪽: 비겁 과다(내 배우자를 노리는 사람)·일지 겁재. 해: 세운이 도화 자리이면서 일지 육합·배우자성(편)·상관이 겹치는 해. */
    var af = 0, aw = [], pf = 0, pw = [], dB = ch.pillars && ch.pillars.day ? ch.pillars.day.b : -1;
    var plist = function (n) { return (st[n] || []).map(function (p) { return PIL_K[p]; }).join('·'); };
    if (st['도화살']) { var dIn = st['도화살'].indexOf('day') >= 0 || st['도화살'].indexOf('hour') >= 0; af += dIn ? 3 : 2; aw.push('도화살(' + plist('도화살') + ')'); }
    if (st['홍염살']) { af += 2; aw.push('홍염살(' + plist('홍염살') + ')'); }
    if (day.unseong === '목욕') { af += 2; aw.push('일주 목욕(함지)'); }
    if ([0, 3, 6, 9].indexOf(dB) >= 0) { af += 1; aw.push('일지 자오묘유(도화 자리)'); }
    if (M_.some(function (x) { return x.k === 'mix'; })) { af += 2; aw.push(male ? '정편재 혼잡' : '관살혼잡'); }
    if (M_.some(function (x) { return x.k === 'over'; })) { af += 2; aw.push(male ? '재다' : '관살태과'); }
    if (sideV >= 20) { af += 1; aw.push(sp.side + ' ' + r0(sideV) + '%'); }
    if (!male && (tg['상관'] || 0) >= 20) { af += 1; aw.push('상관 ' + r0(tg['상관']) + '%'); }
    var dSH = rel.filter(function (r) { return r.kind === 'stem' && r.type === '천간합' && (r.members || []).indexOf('day') >= 0; }).length;
    var dBH = rel.filter(function (r) { return r.kind === 'branch' && r.type === '육합' && (r.members || []).indexOf('day') >= 0; }).length;
    if (dSH >= 2) { af += 2; aw.push('일간 쟁합'); }
    if (dBH >= 2) { af += 2; aw.push('일지 쟁합'); }
    if (seen.stems >= 2) { af += 1; aw.push('배우자성 천간 ' + seen.stems + '곳 투출'); }
    var affLv = af >= 6 ? 'high' : af >= 3 ? 'mid' : 'low';
    if (bi >= 35) { pf += 2; pw.push('비겁 ' + r0(bi) + '%'); }
    if (dTG === '겁재') { pf += 2; pw.push('일지 겁재'); }
    if (M_.some(function (x) { return x.k === 'rob'; })) { pf += 1; pw.push(male ? '군겁쟁재' : '군비쟁부'); }
    if (dHits.some(function (r) { return r.type === '원진' || r.type === '형'; })) { pf += 1; pw.push('배우자궁 원진·형'); }
    var pLv = pf >= 4 ? 'high' : pf >= 2 ? 'mid' : 'low';
    var DOH = function (b) { return [9, 6, 3, 0][[8, 0, 4].indexOf(b) >= 0 ? 0 : [2, 6, 10].indexOf(b) >= 0 ? 2 : [5, 9, 1].indexOf(b) >= 0 ? 1 : 3]; };   // 申子辰→酉 · 寅午戌→卯 · 巳酉丑→午 · 亥卯未→子
    var yB = ch.pillars && ch.pillars.year ? ch.pillars.year.b : -1, dohs = [DOH(yB), DOH(dB)];
    var affYears = seun.filter(function (x) { return x.year <= nowY + 11; }).map(function (x) {
      var w = [];
      if (dohs.indexOf(x.b) >= 0) w.push('도화 세운');
      if (dB >= 0 && (x.b + dB) % 12 === 1) w.push('일지 육합');
      if (x.stemTG === sp.side) w.push(sp.side);
      if (!male && x.stemTG === '상관') w.push('상관');
      return { y: x.year, age: x.year - by, why: w, n: w.length + (w.indexOf('도화 세운') >= 0 ? 1 : 0) };
    }).filter(function (q) { var d = q.why.indexOf('도화 세운') >= 0; return (d && q.why.length >= 2) || (q.why.indexOf('일지 육합') >= 0 && q.why.indexOf(sp.side) >= 0); }).slice(0, 4);

    /* ── 결혼 생활 모양: 떨어져 삶·주말부부·각자 생활(배우자궁 충·역마·고신과숙·공망·배우자성이 먼 자리에만) ── */
    var fp = 0, fw = [], cdy = ch.cells && ch.cells.day || {};
    if (dHits.some(function (r) { return r.type === '충'; })) { fp += 3; fw.push('배우자궁 충'); }
    if (/역마/.test(cdy.sinsal12 || '') || (st['역마살'] || []).indexOf('day') >= 0) { fp += 2; fw.push('일지 역마'); } else if (/지살/.test(cdy.sinsal12 || '')) { fp += 1; fw.push('일지 지살'); }
    if (lone.some(function (n) { return st[n].indexOf('day') >= 0; })) { fp += 2; fw.push('배우자궁 고신·과숙'); }
    if (cdy.gongmangY) { fp += 1; fw.push('배우자궁 공망'); }
    var farOnly = ['year'].some(function (p) { var x = sd.pillars[p]; return x && (spList.indexOf(x.stemTG) >= 0 || spList.indexOf(x.branchTG) >= 0); }) && !['month', 'day', 'hour'].some(function (p) { var x = sd.pillars[p]; return x && ((p !== 'day' && spList.indexOf(x.stemTG) >= 0) || spList.indexOf(x.branchTG) >= 0); });
    if (farOnly) { fp += 1; fw.push('배우자성이 연주에만'); }
    if (bi >= 40) { fp += 1; fw.push('비겁 과다'); }
    var form = { lv: fp >= 4 ? 'apart' : fp >= 2 ? 'own' : 'together', why: fw };

    /* ── 관계 흐름: 대운(10년)·세운(해마다) 좋은 때와 위기 ── */
    var dwFlow = (sd.daewoon || []).filter(function (d) { return d.endYear > nowY; }).slice(0, 4).map(function (d) {
      var rs = (d.relations || []).filter(function (r) { return (r.members || []).indexOf('day') >= 0 && (r.members || []).indexOf('luck') >= 0; });
      var bad = [], good = [];
      rs.forEach(function (r) { if (r.type === '충') bad.push('배우자궁 충'); else if (/형|원진|해|파/.test(r.type)) bad.push('배우자궁 ' + r.type); else if (/합/.test(r.type)) good.push('배우자궁·일간 ' + r.type); });
      if (cutTG.indexOf(d.stemTG) >= 0 || cutTG.indexOf(d.branchTG) >= 0) bad.push((male ? '비겁' : '상관') + ' 대운(배우자성 극)');
      if (spList.indexOf(d.stemTG) >= 0 || spList.indexOf(d.branchTG) >= 0) good.push('배우자성 대운');
      var lv = bad.length > good.length ? 'crisis' : good.length > bad.length ? 'good' : bad.length ? 'mixed' : 'plain';
      return { gz: d.ganzhi, y0: Math.max(d.startYear, nowY), y1: d.endYear - 1, a0: Math.max(d.startAge, age), lv: lv, why: good.concat(bad) };
    });
    var yGood = [], yBad = [];
    (function () { var yy = []; try { yy = M.seunRange(ch, nowY, nowY + 11) || []; } catch (er) { }
      yy.forEach(function (x) {
        var b = [], g2 = [];
        if (dB >= 0 && Math.abs(x.b - dB) === 6) b.push('충'); if (cutTG.indexOf(x.stemTG) >= 0) b.push(x.stemTG);
        if (dB >= 0 && (x.b + dB) % 12 === 1) g2.push('합'); if (spList.indexOf(x.stemTG) >= 0) g2.push(x.stemTG);
        if (b.length && b.length >= g2.length) yBad.push({ y: x.year, age: x.year - by, why: b }); else if (g2.length) yGood.push({ y: x.year, age: x.year - by, why: g2 });
      }); })();
    yGood = yGood.slice(0, 4); yBad = yBad.slice(0, 4);
    marryYears = marryYears.filter(function (m) { return !yBad.some(function (b) { return b.y === m.y; }); });   // 적기와 위기 해는 겹치지 않게

    /* ── 2026-12-16 이혼 조심 해·재혼 시기(만세력 상담자용 시기 모음) ──
       이혼 조심: 이혼·재혼 경향이 중간 이상일 때만. 세운이 배우자궁(일지)을 충(+2)·배우자성을 치는 기운(남 비겁·여 상관) 천간(+2)/지지(+1),
       그 해가 배우자궁 충·극 대운 안이면 +1 → 3점 이상, 22세 이후, 앞으로 20년 안 상위 3개.
       재혼 시기: 첫 이혼 조심 해 다음 해부터, 배우자성 세운(천간 +2·지지 +1)·일지 육합(+2)·배우자 대운 안(+1), 충·극(-3) → 3점 이상 3개(결혼 적기와 같은 셈). */
    var divCut = male ? ['겁재', '비견'] : ['상관'];   // 이혼 조심 해는 조건 없이 예전 기준
    var dwHit = function (y) { return (sd.daewoon || []).some(function (d) { if (!(y >= d.startYear && y < d.endYear)) return false;
      var rs = (d.relations || []).filter(function (r) { return r.type === '충' && (r.members || []).indexOf('day') >= 0 && (r.members || []).indexOf('luck') >= 0; });
      return rs.length > 0 || divCut.indexOf(d.stemTG) >= 0 || divCut.indexOf(d.branchTG) >= 0; }); };
    var divYears = [], reYears = [];
    if (reLv !== 'low') {
      seun.filter(function (x) { return x.year <= nowY + 20 && x.year - by >= 22; }).forEach(function (x) {
        var s = 0, w = [];
        if (dB >= 0 && Math.abs(x.b - dB) === 6) { s += 2; w.push('배우자궁 충'); }
        if (divCut.indexOf(x.stemTG) >= 0) { s += 2; w.push(x.stemTG); } else if (divCut.indexOf(x.branchTG) >= 0) { s += 1; w.push(x.branchTG + '(지지)'); }
        if (s && dwHit(x.year)) { s += 1; w.push('대운도 흔들림'); }
        if (s >= 3) divYears.push({ y: x.year, age: x.year - by, s: s, why: w });
      });
      divYears = divYears.sort(function (a, b) { return b.s - a.s || a.y - b.y; }).slice(0, 3).sort(function (a, b) { return a.y - b.y; });
      if (divYears.length) seun.filter(function (x) { return x.year > divYears[0].y && x.year - by <= 70; }).forEach(function (x) {
        var s = wedScore(x), w = [];
        if (spList.indexOf(x.stemTG) >= 0) w.push(x.stemTG); if (spList.indexOf(x.branchTG) >= 0) { if (w[0] === x.branchTG) w[0] += ' 천간·지지'; else w.push(x.branchTG + '(지지)'); }
        if (dB >= 0 && (x.b + dB) % 12 === 1) w.push('일지 육합');
        if (s > 0 && inWin(x.year, win)) { s += 1; w.push('배우자 대운'); }   // 결혼 적기와 같은 셈
        if (s >= 3 && !divYears.some(function (d) { return d.y === x.year; })) reYears.push({ y: x.year, age: x.year - by, s: s, why: w, care: careOf(x) });
      });
      reYears = reYears.slice(0, 3);
    }

    return { male: male, nowY: nowY, age: age, hourKnown: hourKnown, spouseGroup: sp.grp, childGroup: kid.grp, dominant: dom, hourGroup: hourGrp,
      marry: { lv: mLv, score: mScore, why: M_, times: times, years: marryYears, form: form, flow: dwFlow, good: yGood, bad: yBad }, alone: { lv: aLv, score: aScore }, remarry: { lv: reLv, score: reScore, divYears: divYears, years: reYears },
      child: { lv: kLv, score: kScore, why: K_, count: kids, sex: sex, sonTG: sonTG, dauTG: dauTG, years: kidYears, bad: kidBad },
      types: typesOf(ch, sd, male, hourKnown),
      affair: { lv: affLv, score: af, why: aw, partner: { lv: pLv, score: pf, why: pw }, years: affYears },
      under: { lv: under, hourGroup: hourGrp, clash: hRel.map(function (r) { return r.name || r.type; }) },
      windows: { spouse: win, child: kw } };
  }

  /* ── 문장: 상세풀이(쉬운 말·오해 없게) ── */
  var PLAIN = {
    careYr: "'신중히'가 붙은 해는 인연은 오지만 돈·간섭·다툼 같은 부담이 따라오기 쉬워요. 서두르지 말고 사람을 골라 보세요.",
    marry: { high: '결혼 인연이 뚜렷한 사주예요.', mid: '결혼은 하는 사주예요. 다만 때와 사람을 고르는 데 시간이 걸려요.', low: '솔직히 말하면, 결혼이 늦거나 쉽게 성사되지 않는 편이에요. 그렇다고 결혼을 아예 못 한다는 뜻은 아니에요.' },
    alone: { high: '혼자 살 가능성이 높은 편이에요. 그렇다고 결혼을 아예 못 한다는 뜻은 아니에요. 기다린다고 오는 인연은 아니라서, 기회가 보이면 내가 먼저 움직여야 이어져요.', mid: '혼자 지내는 시기가 길어질 수 있어요. 마음먹고 움직이면 충분히 짝을 만나는 사주예요.', low: '혼자 살 가능성은 낮은 편이에요. 살면서 곁에 사람이 있는 때가 더 많아요.' },
    remarry: { high: '첫 결혼이 끝까지 가지 않을 수도 있어요. 서두른 결혼일수록 흔들리기 쉬우니, 충분히 겪어 보고 정하세요.', mid: '부부 사이가 한 번 크게 흔들리는 때가 올 수 있어요. 그때 대화를 끊지 않는 게 제일 중요해요.', low: '' },
    times: { '1': '결혼은 한 번으로 끝까지 갈 가능성이 커요.', '1~2': '대개 한 번이에요. 다만 크게 흔들린 뒤 다시 가정을 꾸리는 경우도 있어요.', '2+': '결혼을 두 번 이상 하게 될 수도 있어요. 첫 결혼을 서두르지 않을수록 그럴 일은 줄어요.', '0~1': '결혼을 안 하고 지내거나, 늦게 한 번 하는 쪽이에요.', '0~2': '늦게 하거나 안 할 수 있고, 하더라도 한 번에 끝까지 가지 않을 수 있어요.' },
    form: { apart: '결혼해도 한집에 늘 붙어 살지는 않을 수 있어요. 일 때문에 떨어져 살거나 주말부부로 지낼 가능성이 커요. 오히려 조금 떨어져 있어야 사이가 오래가요. 처음부터 그렇게 정하고 시작하면 덜 다퉈요.', own: '한집에 살아도 각자 생활이 뚜렷한 부부가 되기 쉬워요. 방도, 일정도, 쓰는 돈도 따로인 게 편해요. 혼자만의 시간을 지켜 줘야 사이가 좋아요.', together: '결혼하면 한집에서 생활을 함께 꾸리는 쪽이에요. 떨어져 지내는 기간이 길어지면 오히려 관계가 식기 쉬워요.' },
    flowLv: { good: '사람 사이가 편하게 풀리는 10년이에요. 만나는 사람과 마음이 잘 맞고, 함께 사는 사이라면 정이 더 깊어져요.', crisis: '관계가 흔들리기 쉬운 10년이에요. 다툼·이별·떨어져 지내는 일이 이 시기에 몰려요. 큰 결정은 감정이 가라앉은 뒤에 하세요.', mixed: '좋은 일과 흔들리는 일이 같이 오는 10년이에요. 가까워지는 만큼 부딪히는 일도 늘어요.', plain: '사람 사이에 큰 변화가 없는 10년이에요. 내가 움직이는 만큼만 달라져요.' },
    yGood: '서로 마음이 잘 맞는 해예요. 고백·화해·결혼 이야기를 꺼내기 좋아요.',
    yBad: '말 한마디에 크게 다투거나 생활이 흔들리기 쉬운 해예요. 이 해에는 이별·별거 같은 큰 결정을 미루세요.',
    child: { high: '자녀 인연이 뚜렷한 편이에요.', mid: '자녀 인연은 보통이에요. 바란다면 시기를 정해 두고 준비하면 돼요.', low: '자녀 인연이 늦게 오거나 약한 편이에요. 그렇다고 자녀가 아예 없다는 뜻은 아니에요. 바란다면 좋은 시기를 놓치지 않는 게 중요해요.' },
    kids: { '0~1': '옛 방식으로 세면 자녀는 없거나 한 명 쪽이에요.', '1~2': '옛 방식으로 세면 자녀는 한두 명 쪽이에요.', '2~3': '옛 방식으로 세면 자녀는 두세 명 쪽이에요.' },
    sex: { son: '둘 중에서는 아들일 가능성이 조금 더 커요.', dau: '둘 중에서는 딸일 가능성이 조금 더 커요.', both: '아들과 딸은 비슷하게 봐요.', none: '아들일지 딸일지는 뚜렷하지 않아요.' },
    // 결혼하지 않으면 배우자 기운이 가는 곳(남=재성 → 돈·일, 여=관성 → 직장·명예) + 가장 큰 기운으로 사는 모습
    single: { M: '혼자 살면 연애에 쓸 힘을 돈과 일에 써요. 재테크도 열심히 하고, 내 생활을 내 방식대로 단단하게 꾸려요.', F: '혼자 살면 연애에 쓸 힘을 일에 써요. 직장에서 자리를 잡고 인정받으면서, 흔히 말하는 "일과 결혼한" 사람이 되기 쉬워요.' },
    singleDom: { 비겁: '친구·동료가 가족처럼 곁을 지켜 줘서 외로움이 덜한 편이에요.', 식상: '취미·창작·먹고 즐기는 일로 하루를 꽉 채우며 사는 쪽이에요.', 재성: '돈을 모으고 불리는 재미가 커서, 혼자여도 먹고사는 걱정은 덜해요.', 관성: '맡은 일에 몰두하면서 회사에서 자리를 높여 가요.', 인성: '공부·신앙·혼자만의 깊은 관심사로 마음을 채우는 쪽이에요.' },
    unusedKid: { M: '아이에게 쏟을 정을 후배나 부하, 내가 책임지는 일에 쏟게 돼요. 내가 키운 사람이 자식처럼 느껴질 때가 있어요.', F: '아이에게 쏟을 정을 내가 만든 것들에 쏟게 돼요. 일의 결과물이나 작품, 가르친 사람이 자식처럼 느껴져요.' },
    under: { high: '후배·부하·제자 복이 있는 편이에요. 내가 가르치고 챙긴 사람이 잘되고, 나를 따르는 사람도 생겨요.', mid: '아랫사람 인연은 보통이에요. 잘 챙기면 돌아오고, 내버려 두면 그만큼만 남아요.', low: '아랫사람 덕은 약한 편이에요. 맡기느니 직접 하는 게 속 편하죠. 그래도 일을 나눠 맡기는 연습이 필요해요.' },
    underHour: { 비겁: '내가 키운 사람이 나중에 나와 겨루는 사이가 되기 쉬워요.', 식상: '내가 가르친 사람이 나보다 잘 되는 일이 생겨요.', 재성: '아랫사람 덕에 돈이나 실속을 챙기는 일이 생겨요.', 관성: '아랫사람 일로 내가 책임질 일이 생기기 쉬워요.', 인성: '오히려 아랫사람이 나를 챙겨 주는 편이에요.' },
    underClash: '믿던 후배나 부하와 틀어지는 일이 한 번은 생기기 쉬워요. 돈과 권한은 처음부터 선을 그어 두세요.'
  };
  /* ── 문장: 만세력(상담자용·솔직) ── */
  var BLUNT = {
    marry: { high: '결혼 인연 강함', mid: '결혼 가능 · 시기와 조건을 탐', low: '결혼 어려움 · 만혼 또는 미혼 경향' },
    alone: { high: '독신 가능성 높음', mid: '독신 가능성 중간', low: '독신 가능성 낮음' },
    remarry: { high: '이혼·재혼 경향 뚜렷', mid: '부부 자리 변동 있음', low: '부부 자리 변동 적음' },
    times: { '1': '1회', '1~2': '1~2회(재혼 가능)', '2+': '2회 이상(재혼 경향 뚜렷)', '0~1': '0~1회(미혼 또는 만혼 1회)', '0~2': '0~2회(미혼·만혼·재혼 모두 가능)' },
    form: { apart: '별거·주말부부·장거리 경향 뚜렷', own: '동거하되 각자 생활(각방·별도 일정·각자 경제) 경향', together: '동거·공동 생활형' },
    flowLv: { good: '길', crisis: '위기', mixed: '길흉 혼재', plain: '평' },
    child: { high: '자녀 인연 뚜렷', mid: '자녀 인연 보통', low: '자녀 인연 약함 · 늦거나 무자식 경향' },
    kids: { '0~1': '0~1명', '1~2': '1~2명', '2~3': '2~3명' },
    sex: { son: '아들 우세', dau: '딸 우세', both: '아들·딸 고름', none: '판별 어려움' },
    single: { M: '미혼 시 재성이 재물·사업으로 발현 — 일·재테크 중심의 독립 생활', F: '미혼 시 관성이 직장·조직·명예로 발현 — 직업적 성취 중심' },
    singleDom: { 비겁: '비겁 주도: 친구·동료 중심', 식상: '식상 주도: 취미·창작·향유 중심', 재성: '재성 주도: 재물 축적 중심', 관성: '관성 주도: 직위·조직 중심', 인성: '인성 주도: 학문·종교·내면 중심' },
    unusedKid: { M: '무자 시 관성(자녀성)이 부하·후배·책임 맡은 조직으로 발현', F: '무자 시 식상(자녀성)이 작품·결과물·제자로 발현' },
    affair: { high: '바람기 뚜렷 · 기회 오면 넘어가는 형', mid: '바람기 있음 · 유혹에 흔들리는 시기 있음', low: '바람기 약함 · 한 사람형' },
    affairP: { M: { high: '아내 쪽 외도·다른 남자 개입 경향 뚜렷', mid: '아내 주변 경쟁자 신호 있음', low: '배우자 외도 신호 약함' }, F: { high: '남편 쪽 외도·다른 여자 개입 경향 뚜렷', mid: '남편 주변 경쟁자 신호 있음', low: '배우자 외도 신호 약함' } },
    under: { high: '식상 강 — 아랫사람·제자 복 있음', mid: '식상 보통 — 아랫사람 인연 보통', low: '식상 약 — 아랫사람 덕 약함, 독자 처리형' },
    underHour: { 비겁: '시주 비겁 — 아랫사람이 경쟁자로 돌아섬', 식상: '시주 식상 — 키운 사람이 성공', 재성: '시주 재성 — 아랫사람이 재물을 가져옴', 관성: '시주 관성 — 아랫사람 일로 책임 짐', 인성: '시주 인성 — 아랫사람에게 도움 받음' }
  };
  var LV_K = { high: '높음', mid: '중간', low: '낮음' };
  var OLD_NOTE = '결혼 횟수·자녀 수·아들딸은 옛 명리 방식으로 센 경향이에요. 실제로는 본인의 선택과 상황이 훨씬 크게 정해요.';
  var KID_NOTE = '자녀 이야기는 사주에 나타난 자녀 인연의 기운만 본 것이에요. 몸 상태나 임신 가능 여부는 사주로 알 수 없으니, 그건 병원에서 확인하세요.';

  var e = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var CSS = '.mv-box .mv-g.mv-g-time{color:var(--ink,#333);margin-top:18px;padding-top:10px;border-top:1px solid var(--line,#ddd);font-size:14px}.mv-dws{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 8px}.mv-dw{font-size:13px;padding:4px 9px;border-radius:8px;border-left:4px solid #999;background:rgba(127,127,127,.08)}.mv-dw i{display:block;font-style:normal;font-size:12px;opacity:.75}.mv-dw.g{border-color:#3f8f5a}.mv-dw.r{border-color:#d2462f}.mv-dw.o{border-color:#d08a2a}.mv-tl{list-style:none;margin:4px 0;padding:0}.mv-tl li{display:flex;gap:10px;align-items:flex-start;padding:7px 0;border-top:1px dashed var(--line,#ddd)}.mv-tl li:first-child{border-top:0}.mv-ty{flex:none;width:4.2em;font-weight:800;line-height:1.25}.mv-ty small{display:block;font-weight:600;font-size:12px;opacity:.7}.mv-tc{display:flex;flex-wrap:wrap;gap:5px}.mv-tchip{display:inline-block;font-size:13px;font-weight:700;padding:2px 9px;border-radius:999px;color:#fff;background:#888}.mv-tchip i{font-style:normal;font-weight:500;margin-left:5px;opacity:.9}.mv-tchip.g{background:#3f8f5a}.mv-tchip.r{background:#d2462f}.mv-tchip.o{background:#c47a1c}.mv-tchip.b{background:#3a6fb0}.mv-tleg{display:flex;flex-wrap:wrap;gap:4px;margin:6px 0 2px}.mv-tleg .mv-tchip{font-size:11px;padding:1px 7px}.mv-box{margin:14px 0;padding:14px 16px;border-radius:12px;border:1px solid rgba(201,162,90,.35);background:rgba(20,16,12,.35)}.mv-box h4{margin:0 0 6px;font-size:1rem}.mv-sub{margin:12px 0 4px;font-weight:700}.mv-row{display:flex;gap:8px;align-items:baseline;margin:8px 0;line-height:1.6}.mv-k{flex:none;min-width:5.5em;font-weight:700;color:#c9a25a}.mv-why{margin:6px 0 0;padding-left:1.1em;line-height:1.65}.mv-why li{margin:3px 0}.mv-pl{color:#7fb98a}.mv-mi{color:#e08a7a}.mv-note{font-size:.85em;opacity:.75;margin-top:8px}.mv-tag{display:inline-block;padding:1px 8px;border-radius:999px;font-size:.82em;margin-left:6px;border:1px solid currentColor}.mv-tag.high{color:#7fb98a}.mv-tag.mid{color:#c9a25a}.mv-tag.low{color:#e08a7a}.mv-yrs{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.mv-yr{padding:3px 10px;border-radius:999px;border:1px solid rgba(201,162,90,.5);font-size:.9em}.mv-box .mv-g{margin:14px 0 2px;font-weight:900;font-size:13px;color:var(--seal,#b3402a)}.mv-box .mv-g-good{color:var(--good,#3f8f5a)}.mv-box .mv-none{margin:6px 0;color:var(--ink-3,#888);font-size:13px}.mv-box .mv-more{margin-top:12px;border-top:1px solid var(--line,#ddd);padding-top:6px}.mv-box .mv-more>summary{cursor:pointer;font-weight:800;font-size:13px;color:var(--ink-2,#666);padding:6px 0}';
  function injectCss() { if (typeof document === 'undefined' || document.getElementById('mv-style')) return; var s = document.createElement('style'); s.id = 'mv-style'; s.textContent = CSS + PCSS; document.head.appendChild(s); }
  var sign = function (x) { var v = x.m != null ? (x.m - (x.a || 0) / 2) : x.v; return v > 0 ? 'mv-pl' : v < 0 ? 'mv-mi' : ''; };
  var SEX_K = { son: '아들', dau: '딸' };
  var yrChip = function (y, extra) { return '<span class="mv-yr">' + y.y + '년(' + y.age + '세)' + (extra ? ' · ' + extra : '') + '</span>'; };

  var FLV_K = { good: '좋은 흐름', crisis: '위기', mixed: '좋은 일과 흔들림이 함께', plain: '잔잔함' };
  function flowPlain(v) {
    var f = v.marry.flow || [], h = '';
    if (f.length) h += '<p class="mv-sub">시기별 관계 흐름</p><ul class="mv-why">' + f.map(function (d) { return '<li class="' + (d.lv === 'good' ? 'mv-pl' : d.lv === 'crisis' ? 'mv-mi' : '') + '"><b>' + d.y0 + '~' + d.y1 + '년 · ' + FLV_K[d.lv] + '</b> ' + e(PLAIN.flowLv[d.lv]) + '</li>'; }).join('') + '</ul>';
    var gd = v.marry.good.filter(function (y) { return !v.marry.years.some(function (m) { return m.y === y.y; }); });
    if (gd.length) h += '<p class="mv-sub">관계가 좋아지기 쉬운 해</p><div class="mv-yrs">' + gd.map(function (y) { return yrChip(y); }).join('') + '</div><p class="mv-note" style="opacity:1">' + e(PLAIN.yGood) + '</p>';
    if (v.marry.bad.length) h += '<p class="mv-sub">위기가 오기 쉬운 해</p><div class="mv-yrs">' + v.marry.bad.map(function (y) { return yrChip(y); }).join('') + '</div><p class="mv-note" style="opacity:1">' + e(PLAIN.yBad) + '</p>';
    return h;
  }
  function plainHtml(v, o) {
    if (!v) return ''; o = o || {}; injectCss();
    var basis = o.basis || function (h) { return '<details class="reading-why-fold"><summary>명리 근거 보기</summary>' + h + '</details>'; };
    var P = function (t) { return t ? '<p class="lead">' + e(t) + '</p>' : ''; };
    var ul = function (a) { return a.length ? '<ul class="mv-why">' + a.map(function (x) { return '<li class="' + sign(x) + '">' + e(x.plain) + '</li>'; }).join('') + '</ul>' : ''; };
    var g = v.male ? 'M' : 'F', part = o.part || 'both', h = '';
    if (part !== 'child') {
      var why = v.marry.why.filter(function (x) { return x.k !== 'ok'; }).slice(0, 4);
      h += '<div class="mv-box"><h4>솔직하게, 결혼은 할까</h4>' + P(PLAIN.marry[v.marry.lv]) + P(PLAIN.alone[v.alone.lv]) + P(PLAIN.remarry[v.remarry.lv]) +
        '<p class="mv-sub">결혼은 몇 번</p>' + P(PLAIN.times[v.marry.times]) + '<p class="mv-sub">결혼하면 어떻게 살까</p>' + P(PLAIN.form[v.marry.form.lv]) + flowPlain(v) +
        (v.marry.years.length ? '<p class="mv-sub">결혼하기 좋은 해</p><div class="mv-yrs">' + v.marry.years.map(function (y) { return yrChip(y, y.care ? '신중히' : ''); }).join('') + '</div>' + (v.marry.years.some(function (y) { return y.care; }) ? '<p class="mv-note" style="opacity:1">' + e(PLAIN.careYr) + '</p>' : '') + '<p class="mv-note">결혼할 만한 사람을 만나거나, 만나던 사람과 더 가까워지기 쉬운 해예요. 이 해에 꼭 결혼하게 된다는 뜻은 아니고, 결심하기 쉬운 해라는 뜻이에요.</p>' : '') +
        (why.length ? ul(why) : '') +
        (v.alone.lv !== 'low' || v.marry.lv === 'low' ? '<p class="mv-sub">결혼을 안 하게 된다면</p>' + P(PLAIN.single[g]) + P(PLAIN.singleDom[v.dominant]) : '<p class="mv-sub">결혼운이 있는데 결혼을 안 한다면</p>' + P(PLAIN.single[g])) +
        '<p class="mv-note">' + e(OLD_NOTE) + '</p>' + basis('<p class="dp-note">' + e(v.marry.why.map(function (x) { return x.term; }).join(' · ') + ' · 결혼 횟수 ' + BLUNT.times[v.marry.times] + ' · 생활 모양 ' + (v.marry.form.why.join('·') || '특이 신호 없음')) + '</p>') + '</div>';
    }
    if (part !== 'marry') {
      var kw2 = v.child.why.filter(function (x) { return x.k !== 'ok'; }).slice(0, 3);
      h += '<div class="mv-box"><h4>솔직하게, 자녀는 생길까</h4>' + P(PLAIN.child[v.child.lv]) + (v.hourKnown ? '' : P('태어난 시간을 몰라 자녀 자리는 빼고 봤어요.')) +
        '<p class="mv-sub">몇 명, 아들일까 딸일까</p>' + P(PLAIN.kids[v.child.count] + ' ' + PLAIN.sex[v.child.sex]) +
        (v.child.years.length ? '<p class="mv-sub">자녀 인연이 들어오는 해</p><div class="mv-yrs">' + v.child.years.map(function (y) { return yrChip(y, SEX_K[y.sex] ? SEX_K[y.sex] + ' 기운' : ''); }).join('') + '</div>' : v.age > 45 ? P('자녀가 생길 때를 따질 나이는 지났어요. 지금은 아래 후배·아랫사람 이야기를 봐 주세요.') : P('앞으로 몇 해 안에는 아이가 생기기 쉬운 해가 뚜렷하지 않아요. 바란다면 시기를 내가 먼저 정해 두는 게 나아요.')) +
        (v.child.bad.length && v.age <= 50 ? '<p class="mv-sub">자녀 일로 마음 쓸 일이 생기기 쉬운 해</p><div class="mv-yrs">' + v.child.bad.map(function (y) { return yrChip(y); }).join('') + '</div><p class="mv-note" style="opacity:1">아이 계획이 어긋나거나, 아이가 있다면 아이 문제로 신경 쓸 일이 늘기 쉬운 해예요. 무리한 일정은 피하고 몸을 먼저 챙기세요.</p>' : '') + (kw2.length ? ul(kw2) : '') +
        '<p class="mv-sub">자녀운이 있는데 자녀가 없다면</p>' + P(PLAIN.unusedKid[g]) +
        '<p class="mv-sub">후배·부하·제자 인연</p>' + P(PLAIN.under[v.under.lv]) + P(v.under.hourGroup ? PLAIN.underHour[v.under.hourGroup] : '') + P(v.under.clash.length ? PLAIN.underClash : '') +
        '<p class="mv-note">' + e(OLD_NOTE + ' ' + KID_NOTE) + '</p>' + basis('<p class="dp-note">' + e(v.child.why.map(function (x) { return x.term; }).join(' · ') + ' · 아들 ' + v.child.sonTG + '·딸 ' + v.child.dauTG) + '</p>') + '</div>';
    }
    return h;
  }
  // 2026-12-16 시기 한눈에(만세력 상담자용): 대운 띠 + 해마다 한 줄(그 해에 걸린 신호 칩 모음)
  var TK = [['marry', '결혼 적기', 'g'], ['good', '관계 좋음', 'g'], ['re', '재혼 시기', 'g'], ['kid', '자녀 적기', 'b'],
    ['bad', '관계 위기', 'r'], ['div', '이혼 조심', 'r'], ['aff', '바람 조심', 'o'], ['kidBad', '자녀 조심', 'o']];
  // 해마다 걸린 신호 모음 — 한 사람 '시기 한눈에'와 두 사람 비교가 같이 쓴다
  function timeData(v) {
    var by = {}, add = function (k, a, f) { (a || []).forEach(function (y) { var o = by[y.y] || (by[y.y] = { y: y.y, age: y.age, t: [] }); o.t.push({ k: k, w: f ? f(y) : '' }); }); };
    var why = function (y) { return (y.why || []).join('·'); };
    var care = function (y) { return y.care ? '배우자성 기신·주의' : ''; };
    add('marry', v.marry.years, care); add('good', v.marry.good, why); add('bad', v.marry.bad, why);
    add('div', v.remarry.divYears, why); add('re', v.remarry.years, function (y) { return [why(y), care(y)].filter(Boolean).join('·'); });
    add('aff', v.affair && v.affair.years, why);
    if (v.age <= 45) add('kid', v.child.years, function (y) { return SEX_K[y.sex] || ''; }); add('kidBad', v.child.bad, why);
    // 같은 해 겹침 정리: 이혼 조심이 있으면 관계 위기는 빼고, 결혼 적기·재혼 시기가 있으면 관계 좋음은 뺀다
    Object.keys(by).forEach(function (y) { var t = by[y].t, has = function (k) { return t.some(function (x) { return x.k === k; }); };
      by[y].t = t.filter(function (x) { return !(x.k === 'bad' && has('div')) && !(x.k === 'good' && (has('marry') || has('re'))); }); });
    var ys = Object.keys(by).map(Number).sort(function (a, b) { return a - b; });
    var reNote = v.remarry.lv === 'low' ? '부부 자리 변동이 적어 이혼·재혼 시기는 따로 뽑지 않았어요.' : !v.remarry.divYears.length ? '이혼·재혼 경향은 있으나 앞으로 20년 안에 배우자궁을 크게 치는 해는 뚜렷하지 않아요.' : !v.remarry.years.length ? '이혼 조심 해 뒤로 배우자성이 다시 들어오는 재혼 시기는 뚜렷하지 않아요.' : '';
    return { by: by, years: ys, reNote: reNote };
  }
  var TK_I = function (k) { for (var i = 0; i < TK.length; i++) if (TK[i][0] === k) return i; return 99; };
  var chips = function (t, esc) { return t.slice().sort(function (a, b) { return TK_I(a.k) - TK_I(b.k); }).map(function (x) {
    var d = TK[TK_I(x.k)]; return '<span class="mv-tchip ' + d[2] + '">' + esc(d[1]) + (x.w ? '<i>' + esc(x.w) + '</i>' : '') + '</span>'; }).join(''); };
  var flowHtml = function (v, esc) { return (v.marry.flow || []).map(function (d) { var c = d.lv === 'good' ? 'g' : d.lv === 'crisis' ? 'r' : d.lv === 'mixed' ? 'o' : 'n';
    return '<span class="mv-dw ' + c + '"><b>' + (d.y0 === d.y1 ? d.y0 : d.y0 + '~' + d.y1) + '</b> ' + esc(d.gz) + ' · ' + esc(BLUNT.flowLv[d.lv]) + (d.why.length ? '<i>' + esc(d.why.join('·')) + '</i>' : '') + '</span>'; }).join(''); };
  var legendHtml = function () { return '<p class="mv-tleg">' + TK.map(function (t) { return '<span class="mv-tchip ' + t[2] + '">' + t[1] + '</span>'; }).join('') + '</p>'; };
  function timeHtml(v, esc) {
    var T = timeData(v), by = T.by, ys = T.years, reNote = T.reNote, flow = flowHtml(v, esc);
    var rows = ys.map(function (y) { var o = by[y];
      return '<li><span class="mv-ty">' + y + '<small>' + o.age + '세</small></span><span class="mv-tc">' + chips(o.t, esc) + '</span></li>'; }).join('');
    return '<p class="mv-g mv-g-time">시기 한눈에 · 해 ' + ys.length + '개</p>' + (flow ? '<div class="mv-dws">' + flow + '</div>' : '') +
      (rows ? '<ul class="mv-tl">' + rows + '</ul>' : '<p class="mv-none">앞으로 뚜렷한 시기 신호 없음</p>') +
      legendHtml() + (reNote ? '<p class="mv-none">' + esc(reNote) + '</p>' : '');
  }
  /* 상담자용 줄 자료 — 한 사람 카드(consultHtml)와 두 사람 비교(pairHtml)가 같은 판정 문장을 쓴다.
     out: {kind:'alert'|'good'|'prof'|'calm', k, lv, t, inv} · 근거 목록은 {kind:'calm', part:'marry'|'child', list} (시기 줄은 '시기 한눈에'가 맡아 뺀다) */
  var TAG = function (lv, inv, esc) { return lv ? '<span class="mv-tag ' + (inv ? { high: 'low', low: 'high', mid: 'mid' }[lv] : lv) + '">' + LV_K[lv] + '</span>' : ''; };
  var liHtml = function (a, esc) { return '<ul class="mv-why">' + a.map(function (x) { return '<li class="' + sign(x) + '"><b>' + esc(x.term) + '</b> — ' + esc(x.blunt) + '</li>'; }).join('') + '</ul>'; };
  var NOTE = '원국 구조·신살·남은 대운·세운을 규칙으로 합산한 경향 판정입니다. 결혼 횟수·자녀 수·성별은 전통 명리 방식(남명 편관=아들·정관=딸, 여명 상관=아들·식신=딸)의 추정이며, 의학적 임신 가능 여부와 무관합니다. 배우자·자녀 생김새·마음은 배우자성·자녀성 오행을 황제내경 영추 「음양이십오인」 오형인에 비춘 추측입니다.';
  function consultRows(v) {
    var g = v.male ? 'M' : 'F', out = [];
    var TIME = ['결혼 적기', '대운 흐름', '세운 길', '세운 위기', '자녀 적기', '자녀 위험', '바람 조심 해'];   // 2026-12-16 시기는 '시기 한눈에'로 모음
    var BAD_HI = ['독신', '이혼·재혼', '바람기', '배우자 외도', '고부·장서', '시댁·친정'], GOOD_HI = ['결혼', '자녀'];
    var PROF = ['어떤 배우자', '배우자 기질', '배우자 생김새', '배우자 마음', '부부 사이', '배우자 능력', '만나는 곳', '나이 차', '배우자 직업', '배우자 집안', '아들', '딸', '자녀 생김새', '자녀 마음', '자녀 재능', '자녀와 관계', '자녀 자립'];
    var kindOf = function (k, lv, t) {
      if (TIME.indexOf(k) >= 0) return 'time';
      if (BAD_HI.indexOf(k) >= 0) return lv === 'high' || lv === 'mid' ? 'alert' : 'calm';
      if (GOOD_HI.indexOf(k) >= 0) return lv === 'low' ? 'alert' : lv === 'high' ? 'good' : 'calm';
      if (k === '자녀 위험' || k === '바람 조심 해' || k === '세운 위기') return t && t !== '해당 없음' ? 'alert' : 'calm';
      if (k === '자녀 조심') return 'alert';
      if (k === '결혼 적기' || k === '자녀 적기' || k === '세운 길') return t && t !== '해당 없음' && !/생략/.test(t) ? 'good' : 'calm';
      if (k === '자녀와 관계' && /속 썩|눌림/.test(t)) return 'alert';
      if (k === '배우자 능력' && /휘둘림|덕 약함/.test(t)) return 'alert';
      if (k === '부부 사이' && /다툼|압박|거침/.test(t)) return 'alert';
      if (k === '결혼 횟수' && /2회 이상|재혼 경향/.test(t)) return 'alert';
      return PROF.indexOf(k) >= 0 ? 'prof' : 'calm';
    };
    var row = function (k, lv, t, inv) { var kd = kindOf(k, lv, t); if (kd !== 'time') out.push({ kind: kd, k: k, lv: lv, t: t, inv: inv }); return ''; };
    var li = function (a, part) { if (a.length) out.push({ kind: 'calm', part: part, list: a }); return ''; };
    var yrs = function (a, f) { return a.length ? a.map(function (y) { return y.y + '(' + y.age + '세' + (f ? f(y) : '') + ')'; }).join(', ') : '해당 없음'; };
      row('결혼', v.marry.lv, BLUNT.marry[v.marry.lv]) + row('독신', v.alone.lv, BLUNT.alone[v.alone.lv]) + row('이혼·재혼', v.remarry.lv, BLUNT.remarry[v.remarry.lv]) + row('결혼 횟수', '', BLUNT.times[v.marry.times]) +
      row('부부 생활', '', BLUNT.form[v.marry.form.lv] + (v.marry.form.why.length ? ' (' + v.marry.form.why.join('·') + ')' : '')) + (v.types ? row('어떤 배우자', '', (v.types.spouse.star ? v.types.spouse.star + ' — ' : '') + v.types.spouse.starTxt) + row('배우자 기질', '', v.types.spouse.el + '(' + ({ '목': '木', '화': '火', '토': '土', '금': '金', '수': '水' })[v.types.spouse.el] + ') 기운 — ' + v.types.spouse.elTxt) + row('배우자 생김새', '', v.types.spouse.el + '형인 — ' + v.types.spouse.look) + row('배우자 마음', '', v.types.spouse.mind) + row('부부 사이', '', '일지 ' + v.types.spouse.seat + ' — ' + v.types.spouse.seatTxt + (v.types.spouse.unTxt ? ' · 일지 ' + v.types.spouse.un + ' — ' + v.types.spouse.unTxt : '')) + row('배우자 능력', '', v.types.spouse.power) + (v.types.spouse.meet ? row('만나는 곳', '', v.types.spouse.meet.where.join(' · ') || '뚜렷한 자리 없음 — 소개·일상') + row('나이 차', '', v.types.spouse.meet.age) + row('배우자 직업', '', v.types.spouse.meet.job) + row('배우자 집안', '', v.types.spouse.meet.family) + row(v.male ? '고부·장서' : '시댁·친정', v.types.spouse.meet.inlaw.lv, { high: (v.male ? '고부 갈등 뚜렷 — 아내와 어머니 사이에 끼는 구조, 따로 사는 게 낫다' : '시댁 갈등 뚜렷 — 시댁 입김에 눌리기 쉬움, 거리 두는 게 낫다'), mid: (v.male ? '고부 사이 잔갈등 — 중간에서 말 전하지 말 것' : '시댁과 잔갈등 — 돈·명절 문제 선 긋기'), low: '양가 갈등 신호 약함' }[v.types.spouse.meet.inlaw.lv] + (v.types.spouse.meet.inlaw.why.length ? ' (' + v.types.spouse.meet.inlaw.why.join(' · ') + ')' : ''), 1) : '') : '') + row('결혼 적기', '', yrs(v.marry.years)) + row('대운 흐름', '', (v.marry.flow || []).map(function (d) { return d.gz + '(' + d.y0 + '~' + d.y1 + ') ' + BLUNT.flowLv[d.lv] + (d.why.length ? '[' + d.why.join('·') + ']' : ''); }).join(' / ') || '해당 없음') + row('세운 길', '', yrs(v.marry.good, function (y) { return ' ' + y.why.join('·'); })) + row('세운 위기', '', yrs(v.marry.bad, function (y) { return ' ' + y.why.join('·'); })) + li(v.marry.why, 'marry') +
      row('미혼 시', '', BLUNT.single[g] + ' · ' + (BLUNT.singleDom[v.dominant] || '')) +
      row('자녀', v.child.lv, BLUNT.child[v.child.lv]) + row('자녀 수', '', BLUNT.kids[v.child.count] + ' · ' + BLUNT.sex[v.child.sex] + ' (아들 ' + v.child.sonTG + '·딸 ' + v.child.dauTG + ')') +
      row('자녀 적기', '', v.age > 45 ? '45세 초과 — 산정 생략' : yrs(v.child.years, function (y) { return SEX_K[y.sex] ? ' ' + SEX_K[y.sex] : ''; })) + li(v.child.why, 'child') +
      row('자녀 위험', '', yrs(v.child.bad, function (y) { return ' ' + y.why.join('·'); })) + (v.types ? row('아들', '', v.types.kid.son.tg + ' — ' + v.types.kid.son.txt) + row('딸', '', v.types.kid.dau.tg + ' — ' + v.types.kid.dau.txt) + (v.types.kid.son.on || v.types.kid.dau.on ? row('자녀 생김새', '', v.types.kid.el + '형인 — ' + v.types.kid.look) + row('자녀 마음', '', v.types.kid.mind) : '') + row('자녀 재능', '', v.types.kid.talent.join(' · ')) + row('자녀와 관계', '', v.types.kid.rel) + (v.types.kid.indep ? row('자녀 자립', '', '시주 ' + v.types.kid.indepUn + ' — ' + v.types.kid.indep) : '') + (v.types.kid.care.length ? row('자녀 조심', '', v.types.kid.care.join(' · ')) : '') : '') + row('무자 시', '', BLUNT.unusedKid[g]) + row('바람기', v.affair.lv, BLUNT.affair[v.affair.lv] + ' — ' + (v.affair.why.join(' · ') || '도화·혼잡·쟁합 없음'), 1) + row('배우자 외도', v.affair.partner.lv, BLUNT.affairP[g][v.affair.partner.lv] + ' — ' + (v.affair.partner.why.join(' · ') || '비겁·겁재 신호 없음'), 1) + row('바람 조심 해', '', yrs(v.affair.years, function (y) { return ' ' + y.why.join('·'); })) + row('아랫사람', v.under.lv, BLUNT.under[v.under.lv] + (v.under.hourGroup ? ' · ' + BLUNT.underHour[v.under.hourGroup] : '') + (v.under.clash.length ? ' · 시주 ' + v.under.clash.join('·') + ' — 아랫사람과 틀어짐' : ''));
    return out;
  }
  function consultHtml(v, o) {
    if (!v) return ''; o = o || {}; injectCss(); var esc = o.esc || e;
    // 2026-12-16 카드 정리(사용자 "뚜렷한·주의할 신호를 몰아서 먼저, 무난하거나 좋은 신호는 따로"): 먼저 볼 신호 → 좋은 신호 → 배우자·자녀는 어떤 사람(접힘) → 무난·근거(접힘)
    var R = { alert: [], good: [], prof: [], calm: [] };
    consultRows(v).forEach(function (x) {
      R[x.kind].push(x.list ? liHtml(x.list, esc) : '<div class="mv-row"><span class="mv-k">' + esc(x.k) + '</span><span>' + esc(x.t) + TAG(x.lv, x.inv, esc) + '</span></div>'); });
    var head = '<section class="card mv-box" style="background:none"><div class="card-h"><h2>결혼·독신·자녀 판정</h2><span class="note">배우자성 ' + esc(v.spouseGroup) + ' · 자녀성 ' + esc(v.childGroup) + '</span></div>';
    var tail = (v.hourKnown ? '' : '<p class="note">시주 미상 — 자녀궁 판단 제외</p>') + '<p class="note">' + NOTE + '</p></section>';
    return head + '<p class="mv-g">먼저 볼 신호 · ' + R.alert.length + '</p>' + (R.alert.length ? R.alert.join('') : '<p class="mv-none">뚜렷한 주의 신호 없음</p>') +
      (R.good.length ? '<p class="mv-g mv-g-good">좋은 신호 · ' + R.good.length + '</p>' + R.good.join('') : '') + timeHtml(v, esc) +
      (R.prof.length ? '<details class="mv-more"><summary>배우자·자녀는 어떤 사람 (' + R.prof.length + ')</summary>' + R.prof.join('') + '</details>' : '') +
      (R.calm.length ? '<details class="mv-more"><summary>무난한 항목·판정 근거 보기</summary>' + R.calm.join('') + '</details>' : '') + tail;
  }

  /* ── 두 사람 나란히 비교(2026-12-25, 만세력 궁합 탭) — 판정·문장은 한 사람 카드와 같고 배치만 다르다 ── */
  var PCSS = '.mvp .mvp-row{display:grid;grid-template-columns:6.5em minmax(0,1fr) minmax(0,1fr);gap:4px 10px;padding:8px 0;border-top:1px dashed var(--line,#ddd);line-height:1.6;align-items:start}.mvp .mvp-head{border-top:0;border-bottom:2px solid var(--line,#ddd);padding:2px 0 8px}.mvp .mvp-name{font-weight:800;display:flex;flex-wrap:wrap;align-items:center;gap:2px 6px}.mvp .mvp-name small{flex-basis:100%;font-weight:600;font-size:12px;color:var(--ink-3,#888)}.mvp .mvp-dot{display:inline-block;width:10px;height:10px;border-radius:50%;background:var(--pc)}.mvp .mvp-c{min-width:0;overflow-wrap:anywhere;padding-left:8px;border-left:3px solid transparent}.mvp .mvp-c.hit{border-left-color:var(--bad,#d2462f)}.mvp .mvp-who{display:none;font-style:normal;font-size:12px;font-weight:800;color:var(--pc);margin-right:6px}.mvp .mvp-c .mv-why{margin:0}'
    + '.mvp .mvp-sum{margin:8px 0 10px;display:grid;gap:6px}.mvp .mvp-sr{display:grid;grid-template-columns:11em minmax(0,1fr);gap:8px;align-items:center}.mvp .mvp-sr>b{font-size:13px}.mvp .mvp-sr .mv-yrs{margin:0}.mvp .mvp-sr .mv-yr{font-weight:700}.mvp .mvp-sr.g .mv-yr{border-color:#3f8f5a;background:rgba(63,143,90,.12)}.mvp .mvp-sr.r .mv-yr{border-color:#d2462f;background:rgba(210,70,47,.12)}.mvp .mvp-sr.b .mv-yr{border-color:#3a6fb0;background:rgba(58,111,176,.12)}.mvp .mvp-sr.o .mv-yr{border-color:#c47a1c;background:rgba(196,122,28,.12)}.mvp .mvp-sr .mvp-no{color:var(--ink-3,#888);font-size:13px}'
    + '.mvp .mvp-yr{grid-template-columns:6.5em minmax(0,1fr) minmax(0,1fr)}.mvp .mvp-yr.g{background:rgba(63,143,90,.10)}.mvp .mvp-yr.r{background:rgba(210,70,47,.10)}.mvp .mvp-yr.o{background:rgba(196,122,28,.08)}.mvp .mvp-yr.b{background:rgba(58,111,176,.08)}.mvp .mvp-y{font-weight:800;padding-left:4px}.mvp .mvp-y small{display:block;font-size:11.5px;font-weight:800}.mvp .mvp-y small.g{color:#2f7a47}.mvp .mvp-y small.r{color:#c23a24}.mvp .mvp-y small.o{color:#a96510}.mvp .mvp-y small.b{color:#2f5f9a}.mvp .mvp-age{display:block;font-size:12px;opacity:.7}.mvp .mvp-dwp{margin:8px 0}.mvp .mvp-dwp .mv-dws{margin:4px 0}.mvp .mv-tc{gap:4px}.mvp .mv-tc .mv-tchip{border-radius:10px}'
    + '@media (max-width:620px){.mvp .mvp-row{grid-template-columns:minmax(0,1fr)}.mvp .mvp-head{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.mvp .mvp-head>.mvp-k{display:none}.mvp .mvp-who{display:inline}.mvp .mvp-yr{grid-template-columns:4.6em minmax(0,1fr) minmax(0,1fr);gap:4px 6px}.mvp .mvp-yr .mvp-who{display:none}.mvp .mvp-yr .mvp-c{padding-left:0;border-left:0}.mvp .mvp-yr .mv-tchip{font-size:12px;padding:2px 7px}.mvp .mvp-yr .mv-tchip i{display:block;margin:0;font-size:11px}.mvp .mvp-sr{grid-template-columns:minmax(0,1fr);gap:2px}}';
  var INLAW = { '고부·장서': 1, '시댁·친정': 1 };
  function pairRows(a, b) {   // 두 사람 줄을 같은 항목끼리 짝짓는다(남 고부·장서 ↔ 여 시댁·친정은 한 줄)
    var keys = [], map = {};
    [consultRows(a), consultRows(b)].forEach(function (rows, side) {
      var at = 0;
      rows.forEach(function (x) {
        if (x.list) return;
        var id = INLAW[x.k] ? 'inlaw' : x.k, o = map[id];
        if (!o) { o = map[id] = { id: id, v: [null, null] }; keys.splice(at, 0, o); }
        o.v[side] = x; at = keys.indexOf(o) + 1;
      });
    });
    return keys.map(function (o) {
      var has = function (k) { return o.v.some(function (x) { return x && x.kind === k; }); };
      o.sec = has('alert') ? 'alert' : has('good') ? 'good' : has('prof') ? 'prof' : 'calm';
      var ks = o.v.filter(Boolean).map(function (x) { return x.k; }); o.k = ks.length > 1 && ks[0] !== ks[1] ? ks[0] + ' / ' + ks[1] : ks[0];
      return o;
    });
  }
  // 겹치는 해: 적기(결혼·재혼) · 흔들림(관계 위기·이혼 조심) · 자녀 적기
  function pairYears(a, b) {
    var T = [timeData(a), timeData(b)], seen = {};
    T.forEach(function (t) { t.years.forEach(function (y) { seen[y] = 1; }); });
    return Object.keys(seen).map(Number).sort(function (x, y) { return x - y; }).map(function (y) {
      var s = T.map(function (t) { var o = t.by[y], has = function () { var ks = arguments; return !!o && o.t.some(function (q) { return [].indexOf.call(ks, q.k) >= 0; }); };
        return { t: o ? o.t : [], wed: has('marry', 're'), good: has('marry', 're', 'good'), shake: has('bad', 'div'), kid: has('kid') }; });
      return { y: y, s: s };
    });
  }
  function pairHtml(a, b, o) {
    if (!a || !b) return ''; o = o || {}; injectCss(); var esc = o.esc || e, nm = o.names || ['나', '상대'], col = o.colors || ['#3a6fb0', '#a0487a'], vs = [a, b];
    var who = function (i) { return '<i class="mvp-who" style="--pc:' + col[i] + '">' + esc(nm[i]) + '</i>'; };
    var pair = function (label, f, cls) { return '<div class="mvp-row"><span class="mv-k mvp-k">' + esc(label) + '</span>' + [0, 1].map(function (i) { return '<div class="mvp-c' + (cls && cls(i) ? ' hit' : '') + '">' + who(i) + f(i) + '</div>'; }).join('') + '</div>'; };
    var rows = pairRows(a, b), sec = function (k) { return rows.filter(function (r) { return r.sec === k; }); };
    var draw = function (list) { return list.map(function (r) { return pair(r.k, function (i) { var x = r.v[i]; return x ? '<span>' + esc(x.t) + TAG(x.lv, x.inv, esc) + '</span>' : '<span class="mv-none">' + (r.id === '자녀 조심' ? '해당 없음' : '—') + '</span>'; }, function (i) { return r.v[i] && r.v[i].kind === 'alert'; }); }).join(''); };
    var head = '<div class="mvp-row mvp-head"><span class="mvp-k"></span>' + [0, 1].map(function (i) { return '<div class="mvp-c mvp-name"><i class="mvp-dot" style="--pc:' + col[i] + '"></i>' + esc(nm[i]) + '<small>배우자성 ' + esc(vs[i].spouseGroup) + ' · 자녀성 ' + esc(vs[i].childGroup) + ' · ' + vs[i].age + '세</small></div>'; }).join('') + '</div>';

    var ys = pairYears(a, b), pick = function (f) { return ys.filter(function (q) { return f(q.s[0], q.s[1]); }).map(function (q) { return q.y; }); };
    var sum = [['g', '둘 다 결혼·재혼 적기', pick(function (x, y) { return x.wed && y.wed; })],
      ['g', '둘 다 관계 좋음', pick(function (x, y) { return x.good && y.good && !(x.wed && y.wed); })],
      ['b', '둘 다 자녀 적기', pick(function (x, y) { return x.kid && y.kid; })],
      ['r', '둘 다 흔들림', pick(function (x, y) { return x.shake && y.shake; })],
      ['o', nm[0] + '만 흔들림', pick(function (x, y) { return x.shake && !y.shake; })],
      ['o', nm[1] + '만 흔들림', pick(function (x, y) { return !x.shake && y.shake; })]];
    var sumHtml = '<div class="mvp-sum">' + sum.map(function (q) { return '<div class="mvp-sr ' + q[0] + '"><b>' + esc(q[1]) + '</b>' + (q[2].length ? '<span class="mv-yrs">' + q[2].map(function (y) { return '<span class="mv-yr">' + y + '</span>'; }).join('') + '</span>' : '<span class="mvp-no">겹치는 해 없음</span>') + '</div>'; }).join('') + '</div>';
    var flows = '<div class="mvp-dwp">' + [0, 1].map(function (i) { var f = flowHtml(vs[i], esc); return '<div>' + '<b style="color:' + col[i] + '">' + esc(nm[i]) + ' 대운 흐름</b><div class="mv-dws">' + (f || '<span class="mv-none">해당 없음</span>') + '</div></div>'; }).join('') + '</div>';
    var yHead = '<div class="mvp-row mvp-head mvp-yr"><span></span>' + [0, 1].map(function (i) { return '<div class="mvp-c mvp-name"><i class="mvp-dot" style="--pc:' + col[i] + '"></i>' + esc(nm[i]) + '</div>'; }).join('') + '</div>';
    var yRows = ys.map(function (q) {
      var x = q.s[0], y = q.s[1], tag = [];
      if (x.wed && y.wed) tag.push(['g', '둘 다 적기']); else if (x.good && y.good) tag.push(['g', '둘 다 좋음']);
      if (x.shake && y.shake) tag.push(['r', '둘 다 흔들림']);
      else if (x.shake || y.shake) tag.push(['o', (x.shake ? y.good : x.good) ? '엇갈림' : '한쪽 흔들림']);
      if (x.kid && y.kid) tag.push(['b', '둘 다 자녀']);
      var tone = tag.some(function (t) { return t[0] === 'r'; }) ? 'r' : tag.length ? tag[0][0] : '';
      return '<div class="mvp-row mvp-yr ' + tone + '" data-y="' + q.y + '"><div class="mvp-y">' + q.y + tag.map(function (t) { return '<small class="' + t[0] + '">' + t[1] + '</small>'; }).join('') + '</div>' +
        [0, 1].map(function (i) { return '<div class="mvp-c">' + who(i) + '<span class="mvp-age">' + (q.y - (vs[i].nowY - vs[i].age)) + '세</span>' + (q.s[i].t.length ? '<span class="mv-tc">' + chips(q.s[i].t, esc) + '</span>' : '<span class="mv-none">·</span>') + '</div>'; }).join('') + '</div>';
    }).join('');
    var reNotes = [0, 1].map(function (i) { var n = timeData(vs[i]).reNote; return n ? '<p class="mv-none">' + esc(nm[i]) + ' — ' + esc(n) + '</p>' : ''; }).join('');

    var why = function (part) { var l = vs.map(function (v) { return consultRows(v).filter(function (x) { return x.part === part; })[0]; }); return pair(part === 'marry' ? '결혼 근거' : '자녀 근거', function (i) { return l[i] ? liHtml(l[i].list, esc) : '<span class="mv-none">—</span>'; }); };
    var al = sec('alert'), gd = sec('good'), pr = sec('prof'), cm = sec('calm');
    var noHour = [0, 1].filter(function (i) { return !vs[i].hourKnown; }).map(function (i) { return esc(nm[i]); });
    return '<section class="card mv-box mvp" id="mvPair" style="background:none"><div class="card-h"><h2>결혼·독신·자녀 판정 비교</h2><span class="note">' + esc(nm[0]) + ' · ' + esc(nm[1]) + ' 나란히</span></div>' + head +
      '<p class="mv-g">먼저 볼 신호 · ' + al.length + '</p>' + (al.length ? draw(al) : '<p class="mv-none">뚜렷한 주의 신호 없음</p>') +
      (gd.length ? '<p class="mv-g mv-g-good">좋은 신호 · ' + gd.length + '</p>' + draw(gd) : '') +
      '<p class="mv-g mv-g-time">시기 한눈에 · 겹치는 해</p>' + (ys.length ? sumHtml : '<p class="mv-none">앞으로 뚜렷한 시기 신호 없음</p>') + flows +
      (ys.length ? '<details class="mv-more" open><summary>해마다 나란히 보기 (' + ys.length + '개 해)</summary>' + yHead + yRows + legendHtml() + reNotes + '</details>' : reNotes) +
      (pr.length ? '<details class="mv-more"><summary>배우자·자녀는 어떤 사람 (' + pr.length + ')</summary>' + draw(pr) + '</details>' : '') +
      '<details class="mv-more"><summary>무난한 항목·판정 근거 보기</summary>' + draw(cm) + why('marry') + why('child') + '</details>' +
      (noHour.length ? '<p class="note">' + noHour.join('·') + ' 시주 미상 — 자녀궁 판단 제외</p>' : '') + '<p class="note">' + NOTE + '</p></section>';
  }
  /* 2026-12-30 타임라인 장(결혼 이야기·결혼운)도 '결혼하기 좋은 해'와 같은 해를 말하게 — 앞으로 10년 안의 적기 [{y, care}].
     null = 이 판정으로 말하지 않음(55세 초과는 적기를 뽑지 않아 장마다의 예전 계산을 그대로 쓴다). */
  function weddingYears(M, ch, sd, now) {
    try {
      var v = build(M, ch, sd); if (!v || v.age > 55) return null;
      var Y = new Date(now).getUTCFullYear();
      return v.marry.years.filter(function (m) { return m.y >= Y && m.y <= Y + 9; }).map(function (m) { return { y: m.y, care: !!m.care }; });
    } catch (e) { return null; }
  }
  root.MantraMarriage = { weddingYears: weddingYears, build: build, plainHtml: plainHtml, consultHtml: consultHtml, pairHtml: pairHtml, pairRows: pairRows, pairYears: pairYears, injectCss: injectCss, PLAIN: PLAIN, BLUNT: BLUNT };
})(typeof window !== 'undefined' ? window : globalThis);
