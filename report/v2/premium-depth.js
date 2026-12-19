/* 프리미엄 심화 시범 층(2026-11-17) — 서사 엔진(life-narrative.js)이 고른 주 규칙 1개 위에 세 겹을 더한다.
   ① 내면의 구조: 이 사주의 실제 값(기운 묶음 비율·나를 돕는 힘·필요한 기운)으로 쓴 근거 문단 — 장마다 읽는 값이 다르다
   ② 양면성과 반전 / 함께 보는 조건: 공통 프로필의 '긴장 구조'(tensions)마다 붙는 수식 문단, 장당 최대 2개(약점 1 + 강점 1 우선)
   ③ 내게 맞는 한 가지: 필요한 기운(용신이 일간과 맺는 관계)별 개인화 결론 + 다음 장으로 잇는 한 줄
   주 규칙이 하나도 맞지 않는 사주(지금은 DB 원고로 떨어짐)는 BASE(가장 큰 기운 묶음별) 서사로 채운다.
   · 계산식은 바꾸지 않는다: 값은 모두 life-narrative profile() 태그와 ch(만세력 결과)에서 읽기만 한다.
   · 대상 장: premium-depth-data.js 의 MODS 키(시범 4장). 그 밖의 장은 손대지 않는다.
   · 스위치: 운영 공개 스위치 없음(시범). 로컬·미리보기 주소의 ?mantraFlags=premiumDepth 또는 MANTRA_FLAGS.premiumDepth 로만 켠다.
   · 기록: 결과에 premium{version, profile, tensions, mods, base, key} 를 남겨 관리자·감사 도구가 근거를 추적한다.
   검사: tests/premium-depth-sim.cjs */
(function (root) {
  'use strict';
  var R = root.ReportV2 = root.ReportV2 || {};
  var VERSION = 'premium-depth-20261117-1', PROFILE_V = 'profile-1';
  var GN = ['bi', 'sik', 'jae', 'gwan', 'in'];
  var EL_PLAIN = ['나무', '불', '흙', '쇠', '물'];
  var X = function () { return root.MantraPremiumDepthData; };
  var mod5 = function (x) { return ((x % 5) + 5) % 5; };
  var pc = function (v) { return Math.round(v || 0) + '%'; };
  function josa(w, pair) { var s = String(w), c = s.charCodeAt(s.length - 1), has = c >= 0xAC00 && c <= 0xD7A3 ? (c - 0xAC00) % 28 > 0 : /[0-9]$/.test(s) ? /[013678]$/.test(s) : false; var p = pair.split('/'); return s + (has ? p[0] : p[1]); }

  // ── 공통 분석 프로필: 서사 프로필 태그 + 긴장 구조. 같은 사주면 모든 장이 같은 판정을 읽는다 ──
  var T = {
    sanggwan: function (P) { return P.has('pat:상관견관') ? ['pat:상관견관'] : null; },
    inOver: function (P) { var t = ['pat:인성과다', 'pat:효신탈식(도식)', 'g:in:heavy'].filter(P.has); return t.length ? t : null; },
    jaeWeak: function (P) { return P.has('pat:재다신약') ? ['pat:재다신약'] : null; },
    bisplit: function (P) { return P.has('pat:군겁쟁재') ? ['pat:군겁쟁재'] : null; },
    gwanOver: function (P) { return P.has('pat:관살과다') ? ['pat:관살과다'] : P.has('g:gwan:heavy') && P.has('str:weak') ? ['g:gwan:heavy', 'str:weak'] : null; },
    gwanMix: function (P) { return P.has('pat:관살혼잡') ? ['pat:관살혼잡'] : null; },
    sikOver: function (P) { return P.has('pat:식상과다(설기)') ? ['pat:식상과다(설기)'] : null; },
    sikHeavy: function (P) { return P.has('g:sik:heavy') ? ['g:sik:heavy'] : null; },
    sikJae: function (P) { return P.has('g:sik:some') && P.has('g:jae:some') && !P.has('str:veryweak') && !P.has('pat:식상과다(설기)') ? ['g:sik:some', 'g:jae:some'] : null; },
    gwanIn: function (P) { return P.has('g:gwan:some') && P.has('g:in:some') && (P.has('gk:seong') || P.has('gk:part')) ? ['g:gwan:some', 'g:in:some', P.has('gk:seong') ? 'gk:seong' : 'gk:part'] : null; },
    hot: function (P) { return P.has('cl:hot') ? ['cl:hot'] : null; },
    cold: function (P) { return P.has('cl:cold') ? ['cl:cold'] : null; },
    dayClash: function (P) { return P.has('rel:day-clash') ? ['rel:day-clash'] : null; },
    dayHap: function (P) { return P.has('rel:day-hap') && !P.has('rel:day-clash') ? ['rel:day-hap'] : null; },
    wonjin: function (P) { return P.has('rel:wonjin') ? ['rel:wonjin'] : null; },
    strongIdle: function (P) { return P.has('str:strong') && P.has('g:sik:light') && P.has('g:jae:light') ? ['str:strong', 'g:sik:light', 'g:jae:light'] : null; },
    yongAbsent: function (P) { return P.has('yong:absent') ? ['yong:absent'] : null; },
    spouseNone: function (P) { return P.has('spouse:none') ? ['spouse:none'] : null; },
    spouseHeavy: function (P) { return P.has('spouse:heavy') && !P.has('spouse:mix') ? ['spouse:heavy'] : null; },
    spouseMix: function (P) { return P.has('spouse:mix') ? ['spouse:mix'] : null; },
    pyeonjae: function (P) { return P.has('tg:pyeonjae:high') ? ['tg:pyeonjae:high'] : null; },
    jeongjae: function (P) { return P.has('tg:jeongjae:high') && !P.has('tg:pyeonjae:high') ? ['tg:jeongjae:high'] : null; },
    sikNone: function (P) { return P.has('g:sik:none') ? ['g:sik:none'] : null; },
    jaeNone: function (P) { return P.has('g:jae:none') ? ['g:jae:none'] : null; },
    gwanNone: function (P) { return P.has('g:gwan:none') ? ['g:gwan:none'] : null; },
    inNone: function (P) { return P.has('g:in:none') ? ['g:in:none'] : null; },
    gkPa: function (P) { return P.has('gk:pa') ? ['gk:pa'] : null; },
    rootNone: function (P) { return P.has('root:none') ? ['root:none'] : null; },
    hyeong: function (P) { return P.has('rel:hyeong') ? ['rel:hyeong'] : null; },
    stemHap: function (P) { return P.has('rel:stem-hap') ? ['rel:stem-hap'] : null; },
    veryWeak: function (P) { return P.has('str:veryweak') ? ['str:veryweak'] : null; },
    veryStrong: function (P) { return P.has('str:verystrong') ? ['str:verystrong'] : null; },
    biHeavy: function (P) { return P.has('g:bi:heavy') && !P.has('pat:군겁쟁재') ? ['g:bi:heavy'] : null; },
    jaeHeavy: function (P) { return P.has('g:jae:heavy') && !P.has('pat:재다신약') ? ['g:jae:heavy'] : null; },
    gwanHeavy: function (P) { return P.has('g:gwan:heavy') && !P.has('str:weak') ? ['g:gwan:heavy'] : null; },
    inHeavy: function (P) { return P.has('g:in:heavy') ? ['g:in:heavy'] : null; }
  };
  function profile(M, ch, P) {
    // 2026-12-06: 화면 비율은 sd.groups 와 같은 값(소수 한 자리)으로 — 원값을 바로 반올림하면 11.46→11%, sd 쪽은 11.5→12% 로 장마다 달라졌다.
    //   가장 큰·작은 묶음도 sd.dominantGroup·weakestGroup 과 같은 순서(동점이면 앞 묶음이 큰 쪽, 뒤 묶음이 작은 쪽)
    var G = ch.weights.groups.map(function (v) { return Math.round((+v || 0) * 10) / 10; }), dEl = M.stemEl(ch.pillars.day.s), u = ch.unified || {}, dom = 0, min = 0;
    G.forEach(function (v, i) { if (v > G[dom]) dom = i; if (v <= G[min]) min = i; });
    var tensions = {}; Object.keys(T).forEach(function (k) { var hit = T[k](P); if (hit) tensions[k] = hit; });
    var yongG = u.yong != null ? GN[mod5(u.yong - dEl)] : null;
    return {
      v: PROFILE_V, G: G, help: ch.strength.help, zone: ch.strength.zone, dayEl: dEl, dom: GN[dom], min: GN[min],
      yong: u.yong, yongG: yongG, yongPct: u.yong != null ? (ch.weights.pct[u.yong] || 0) : null, mode: u.mode || '',
      djg: GN[mod5(M.stemEl(M.mainHidden(ch.pillars.day.b)) - dEl)],
      tensions: tensions, young: P.has('age:young'), senior: P.has('age:senior')
    };
  }
  var STR_W = { 극약: -1, 태약: -1, 신약: -1, 중화: 0, 신강: 1, 태강: 1, 극왕: 1 };   // 2026-11-20: 엔진 강약 구간(STRENGTH_ZONES)을 그대로 — 경곗값을 따로 두지 않음
  var strWord = function (h, zone) { var w = zone in STR_W ? STR_W[zone] : (h < 42 ? -1 : h > 58 ? 1 : 0); return w < 0 ? '힘이 여린 편' : w > 0 ? '힘이 센 편' : '어느 한쪽으로 크게 기울지 않은 편'; };
  var gName = function (D, g) { return D.G[g] + '(' + D.GT[g] + ')'; };

  // 2026-12-19 계산 설명('다섯 가지 힘 가운데 …') 대신 생활에서 어떤 모습인지로 말한다
  var D_MAX = { bi: '무슨 일이든 내 생각대로 해야 직성이 풀려요. 그래서 남이 정해 준 대로 하는 일에는 금방 시들해져요.', sik: '속에 있는 걸 꺼내야 사는 사람이에요. 말이든 글이든 손으로 만드는 것이든, 꺼내 놓을 데가 없으면 답답해서 못 견뎌요.', jae: '머릿속에서 늘 현실을 계산해요. 무슨 얘기를 들어도 이게 득이 되는지, 얼마가 드는지부터 떠올라요.', gwan: '맡은 일은 끝까지 해내야 마음이 놓여요. 그래서 남들이 대충 넘기는 것도 그냥 못 지나가요.', in: '움직이기 전에 생각을 오래 해요. 충분히 알아보고 납득이 돼야 비로소 몸이 움직여요.' };
  var D_MIN = { bi: '그런데 막상 내 주장을 끝까지 밀고 가야 할 때는 약해져서, 결정적인 순간에 남의 말에 흔들려요.', sik: '그런데 정작 속마음을 꺼내는 건 서툴러서, 말 안 해도 알아주길 바라다 혼자 서운해져요.', jae: '그러다 보니 돈이나 실속을 챙기는 건 자꾸 뒤로 밀려서, 좋은 일 하고도 남는 게 없을 때가 있어요.', gwan: '그만큼 정해진 틀에 맞추는 건 답답해해서, 누가 시키면 하려던 것도 하기 싫어져요.', in: '그러느라 쉬면서 돌아보는 시간은 부족해서, 뒤늦게 아차 할 때가 있어요.' };
  var L_PULL = { bi: '당신은 자기 주관이 뚜렷하고 당당한 사람에게 눈이 가요.', sik: '당신은 말이 재미있고 표현이 많은 사람에게 눈이 가요.', jae: '당신은 능력 있고 현실적인 사람에게 눈이 가요.', gwan: '당신은 반듯하고 책임감 있는 사람에게 눈이 가요.', in: '당신은 생각이 깊고 차분한 사람에게 눈이 가요.' };
  var L_FIT = { bi: '당신에게는 내 편에 서서 함께 버텨 주는 사람이 그래요.', sik: '당신에게는 내 얘기를 꺼내게 해 주고 같이 웃는 사람이 그래요.', jae: '당신에게는 생활을 야무지게 챙기고 같이 계획을 세우는 사람이 그래요.', gwan: '당신에게는 약속을 지키고 기준이 분명한 사람이 그래요.', in: '당신에게는 조급해하지 않고 내 말을 끝까지 들어 주는 사람이 그래요.' };
  // ── ① 내면의 구조: 장마다 읽는 값이 다르다 ──
  var INNER = {
    timeline_self_03: function (pf, D) {
      var G = pf.G, i = GN.indexOf(pf.dom), j = GN.indexOf(pf.min);
      return D_MAX[pf.dom] + ' ' + D_MIN[pf.min];
    },
    timeline_wealth_03: function (pf, D) {
      var G = pf.G, bi = G[0], sik = G[1], jae = G[2];
      var head = '';
      var read = bi >= jae * 2 && bi >= 25 ? '당신이 번 돈은 주로 사람들한테 나가요. 밥값, 빌려준 돈, 의리로 낸 돈이 통장에서 제일 먼저 빠지니, 돈이 왜 안 남는지 궁금하면 사람에게 쓴 돈부터 세어 보세요.'
        // 2026-12-06 비교 말은 화면에 보이는 정수로 — 31% 와 33% 에 '보다 무거워'가 붙지 않게, 차이가 크면 '맞먹어'도 쓰지 않는다
        : jae >= 30 && pf.help < 42 ? '당신은 버는 동안 많이 지치고, 그 피로를 다시 돈으로 풀어요. 그래서 힘들게 번 날일수록 지갑이 쉽게 열려요.'
          : jae < 10 ? '당신은 돈에 큰 관심이 없는 편이라 얼마가 나갔는지도 잘 몰라요. 그러니 저절로 모이기를 기다리지 말고 일부러 챙겨야 남아요.'
            : sik >= 10 && jae >= 10 ? '당신은 버는 재주는 있는데 들어온 돈을 관리하는 데 약해요. 돈이 어디로 갔는지 떠오르지 않는다면, 바로 거기서 새고 있는 거예요.'
              : '그래도 당신에게 크게 새는 구멍은 없어요. 샌다면 매달 무심코 쓰는 작은 돈에서 새요.';
      return head + read;
    },
    timeline_career_07: function (pf, D) {
      var G = pf.G, gw = G[3], me = G[0] + G[1], org = pf.senior || pf.young ? '모임' : '조직';
      var head = '';
      var read = gw < 10 ? org + '의 규칙 자체를 답답하게 느끼는 사람이에요. 그래서 "왜 꼭 이렇게 해야 하지?" 하는 생각이 자주 들 거예요.'
        : gw > me ? org + '에서 할 말을 삼키는 편이에요. 그래서 겉으로는 싸움이 안 나는데, 속에는 하나씩 쌓여요.'
          : me >= gw * 2 ? '아닌 건 아니라고 말하는 사람이에요. 그래서 ' + (pf.young ? '규칙이나 앞장서는 사람' : '윗사람이나 규칙') + '과 자주 부딪혀요.'
            : '맞출 때는 맞추고, 아닌 것 같으면 한마디 하는 편이에요.';
      return head + read + (pf.help < 42 ? ' 게다가 한번 부딪히고 나면 남들보다 오래 지치니, 나설 일은 골라서 나서세요.' : pf.help > 58 ? ' 버티는 힘은 이미 충분하니, 한 걸음 물러서는 연습만 더하면 돼요.' : ' 다행히 버틸 때와 물러설 때를 가릴 줄 아니, 중요한 일에서만 목소리를 내면 돼요.');
    },
    // 끌림·맞음: 주 규칙이 이미 '어떤 사람에게 끌리고 누구와 맞는지'를 말하므로, 여기서는 그 판단이 나온 값만 보여 준다(다른 사람형을 새로 말하면 모순)
    timeline_love_05: function (pf, D, pick, P) {
      var G = pf.G, i = GN.indexOf(pf.dom), id = pick && pick.id || '';
      if (id === 'l05-mix') return '당신 마음속에는 두 가지 이상형이 같이 있어요. 하나는 반듯하고 믿음직한 사람이고, 다른 하나는 자유롭고 자극적인 사람이에요. 그래서 설레는 사람과 같이 살기 편한 사람이 서로 다를 때가 많아요.';
      var s = '사람은 자기와 닮은 사람에게 먼저 끌려요. ' + L_PULL[pf.dom];
      if (pf.yongG && pf.yongG !== pf.dom) s += ' 그런데 오래 편한 사람은 나에게 없는 걸 채워 주는 사람이에요. ' + L_FIT[pf.yongG];
      return s;
    }
  };

  // 데이터 파일의 내면의 구조 함수가 쓰는 도구: 비율·이름·강약 낱말을 한곳에서 만든다(데이터 파일은 계산하지 않고 값만 읽는다)
  function helper(pf, D, c) {
    var i = function (g) { return GN.indexOf(g); }, tg = c.ch.weights.tgPct || {};
    return {
      pf: pf, P: c.P, pick: c.pick, young: pf.young, senior: pf.senior, female: c.ch.gender === 'F',
      pc: pc, josa: josa, v: function (g) { return pf.G[i(g)] || 0; }, p: function (g) { return pc(pf.G[i(g)]); },
      name: function (g) { return gName(D, g); }, plain: function (g) { return D.G[g]; },
      np: function (g) { return D.G[g] + '(' + pc(pf.G[i(g)]) + ')'; },   // 2026-11-23: 본문 비율 표기에서 명리 용어를 뺀다('돈을 다루는 힘(9%)')   // '나와 같은 편 기운(비겁 34%)' — 뒤 조사는 '기운' 받침 기준(은·이·과·을)
      domNP: D.G[pf.dom] + '(' + pc(pf.G[i(pf.dom)]) + ')', minNP: D.G[pf.min] + '(' + pc(pf.G[i(pf.min)]) + ')',
      tg: function (n) { return tg[n] || 0; }, tgp: function (n) { return pc(tg[n] || 0); },
      // 2026-12-06 비율에 붙는 말은 공용 기준 하나(saju-data.js groupWord·groupRank): 'low'|'mid'|'high', '가장'은 실제 1등·꼴찌일 때만
      lvl: function (g) { return lvlOf(pf.G[i(g)]); }, word: function (g) { return LVW[lvlOf(pf.G[i(g)])]; },
      isMin: function (g) { return rankOf(pf.G, i(g)) === 'bottom'; }, isMax: function (g) { return rankOf(pf.G, i(g)) === 'top'; },
      // 2026-12-06 돈 버는 방식 순위는 DeepWealth.modes 점수 하나로(재물 심화 '돈 버는 방식' 막대와 같은 값) — 높은 순 [{key,name,v}], 못 읽으면 null
      modes: function () { var DW = R.DeepWealth, SD = R.SajuData; if (!DW || !DW.modes || !SD || !SD.build) return null; try { var sd = SD.build(c.ch, { now: c.now }); return DW.modes(DW.profile(sd), sd).map(function (m) { return { key: m.key, name: m.name, v: m.v }; }).sort(function (a, b) { return b.v - a.v; }); } catch (e) { return null; } },
      help: pf.help, helpP: pc(pf.help), str: strWord(pf.help, pf.zone), weak: pf.help < 42, strong: pf.help > 58,
      dom: pf.dom, min: pf.min, domName: gName(D, pf.dom), minName: gName(D, pf.min), domP: pc(pf.G[i(pf.dom)]), minP: pc(pf.G[i(pf.min)]),
      yong: pf.yongG, yongEl: pf.yong != null ? EL_PLAIN[pf.yong] : '', yongP: pc(pf.yongPct), yongName: pf.yongG ? D.G[pf.yongG] : '',   // 2026-11-23: '쇠의 성질(내 뜻을 지키는 힘(비겁))'처럼 괄호가 겹치지 않게 이름만
      dayEl: EL_PLAIN[pf.dayEl], dj: pf.djg, djName: gName(D, pf.djg), has: function (t) { return c.P.has(t); }, t: pf.tensions,
      // 같은 장 命簿 저울(fate-blocks-2 vsLean)과 같은 기울기: 'a' | 'b' | '' — 본문 문장을 그림과 같은 쪽으로 고른다(2026-12-05)
      vs: function (set) { return vsSide(pf, c.ch, set); }
    };
  }

  var SDX = function () { return R.SajuData && R.SajuData.groupLevel ? R.SajuData : null; };
  var LVW = { high: '많은 편', mid: '알맞은 편', low: '적은 편' };
  function lvlOf(v) { var S = SDX(); if (S) return S.groupLevel(v); var n = Math.round(v || 0); return n >= 25 ? 'high' : n >= 12 ? 'mid' : 'low'; }
  function rankOf(G, k) { var S = SDX(); if (S) return S.groupRank(G, k); var n = function (j) { return Math.round(G[j] || 0); }, me = n(k), o = [0, 1, 2, 3, 4].filter(function (j) { return j !== k; }); return o.every(function (j) { return n(j) < me; }) ? 'top' : o.every(function (j) { return n(j) > me; }) ? 'bottom' : ''; }
  var GK = ['비겁', '식상', '재성', '관성', '인성'], ELK = ['목', '화', '토', '금', '수'];
  function vsSide(pf, ch, set) {
    var FB = R.FateBlocks; if (!FB || !FB.vsLean) return null;
    var z = ch && ch.strength && ch.strength.zone || '', band = /강|왕/.test(z) ? '신강' : /약/.test(z) ? '신약' : '중화';
    var order = GK.slice().sort(function (a, b) { return Math.round((pf.G[GK.indexOf(b)] || 0) * 10) - Math.round((pf.G[GK.indexOf(a)] || 0) * 10); });
    try { return FB.vsLean({ strength: { band: band }, dominantGroup: order[0], weakestGroup: order[4], dayMaster: { el: ELK[pf.dayEl] } }, set, ch).side; } catch (e) { return null; }
  }

  // ── ② 수식 문단 고르기: 주 규칙이 이미 쓴 조건(same)은 건너뛰고, 약점 1 + 강점 1 을 우선 ──
  function pickMods(chapterId, pf, pick, ch) {
    var D = X(), list = (D.MODS[chapterId] || []);
    var used = pick ? pick.all.concat([].concat.apply([], pick.any || [])) : [];
    if (workOff(chapterId, pf)) return [];
    // 주 규칙이 이미 쓴 조건(그 긴장을 만든 태그 + 문단의 same)은 건너뛴다 — 같은 얘기 두 번 금지
    var ok = list.filter(function (m) { var tg = pf.tensions[m.t]; return tg && !(m.side && [m.side[1], '', null].indexOf(vsSide(pf, ch, m.side[0])) < 0) /* 2026-12-20 같은 장 저울이 반대쪽이면 그 문단을 쓰지 않는다 */ && !(pf.young && (m.adult || ADULT_RE.test(m.text))) && !(m.same || []).concat(tg).some(function (t) { return used.indexOf(t) >= 0; }); });
    var risk = ok.filter(function (m) { return !m.good; }), good = ok.filter(function (m) { return m.good; });
    var out = []; if (risk[0]) out.push(risk[0]); if (good[0]) out.push(good[0]); else if (risk[1]) out.push(risk[1]);
    return out;
  }

  // 운영 공개 스위치(/api/luck-flags premiumDepth) — life-narrative.js 가 스위치를 받을 때 setRemote 로 넘겨 준다
  var remoteOn = false;
  function setRemote(v) { var b = v === true, changed = b !== remoteOn; remoteOn = b; return changed; }
  function on() {
    if (remoteOn) return true;
    try {
      var f = root.MANTRA_FLAGS; if (f && f.premiumDepth === true) return true;
      var h = root.location && root.location.hostname || '';
      if (/^(localhost|127\.0\.0\.1)$/.test(h) || /^[a-z0-9][a-z0-9-]*\.mantramanse\.pages\.dev$/i.test(h)) return /[?&]mantraFlags=[A-Za-z,]*\bpremiumDepth\b/.test(root.location.search || '');
    } catch (e) { }
    return false;
  }
  function covers(chapterId) { var D = X(); return !!(D && D.MODS[chapterId]); }
  // 일 장면이 중심인 장(커리어 전 장 + 데이터의 WORK 목록)은 만 20세 미만·65세 이상에게 수식 문단·결론을 붙이지 않는다(그 나이대 주 규칙이 따로 있음)
  function workOff(id, pf) { var D = X(); return (pf.young || pf.senior) && (/^timeline_career_/.test(id) || (D.WORK || []).indexOf(id) >= 0); }
  // 만 20세 미만에게 쓰지 않을 어른 생활 낱말(문단·결론에 하나라도 있으면 그 문단을 뺀다)
  var ADULT_RE = /회사|직장|출근|퇴근|연봉|이직|퇴사|승진|상사|동료|부서|창업|대출|월급|결혼|배우자|남편|아내|부부|시댁|처가|육아|전세|월세|투자|거래처|팀장|은퇴|노후|동업|계모임|보험|계약/;

  // ctx: { M, ch, now, chapterId, res, pick, P, st, dedupe, luck(), evidence(P, rule, extra), label, version }
  function apply(c) {
    var D = X(); if (!D || !covers(c.chapterId)) return c.res;
    var pf = profile(c.M, c.ch, c.P), id = c.chapterId, dd = function (t) { return c.dedupe(c.st, t); };
    var res = c.res, base = null;
    if (!res) {
      if (workOff(id, pf)) return null;
      base = D.BASE[id] && D.BASE[id][pf.dom]; if (!base) return null;
      if (pf.young && ADULT_RE.test([base.core, base.life, base.conflict, base.advice].join(' '))) return null;
      var rows0 = [{ stage: 'core', text: dd(base.core) }, { stage: 'life', text: dd(base.life) }, { stage: 'conflict', text: dd(base.conflict) }, { stage: 'luck', text: c.luck() }, { stage: 'advice', text: dd(base.advice) }].filter(function (r) { return r.text; });
      res = { chapterId: id, lens: c.lens, rule: 'premium-base:' + pf.dom, hook: base.hook, rows: rows0.map(function (r) { return { stage: r.stage, label: c.label[r.stage], text: r.text }; }), evidence: c.evidence(c.P, null, ['근거 강도: 보통 — 맞는 세부 규칙이 없어, 가장 큰 기운 묶음으로 읽은 바탕 풀이예요.']), trace: [], version: c.version };
    }
    var rows = res.rows.slice(), at = function (stage) { for (var i = 0; i < rows.length; i++) if (rows[i].stage === stage) return i; return -1; };
    // ① 내면의 구조 — 갈등과 약점 바로 뒤
    var innerFn = INNER[id] || (D.INNER && D.INNER[id]), inner = '';
    if (innerFn) { try { inner = INNER[id] ? innerFn(pf, D, c.pick, c.P) : innerFn(helper(pf, D, c)); } catch (e) { inner = ''; } inner = inner ? dd(inner) : ''; }
    if (inner && pf.young && ADULT_RE.test(inner)) inner = '';
    if (inner && pf.senior && /^timeline_career_/.test(id) && /회사|직장|출근|퇴근|상사|팀장|회의|연봉|승진/.test(inner)) inner = '';   // 2026-12-20 은퇴 뒤 이야기를 하는 장에 회사 생활 문단이 끼지 않게
    // 2026-12-19 결론→생활 장면→약점은 한 규칙이 이어 쓴 글이라 그 사이에 끼우지 않고, 셋이 끝난 바로 뒤에 '왜 그런지'로 잇는다(사용자 "문장이 전체적으로 자연스럽게 이어졌으면")
    var inAt = at('conflict'); if (inAt < 0) inAt = at('life'); if (inAt < 0) inAt = at('core');
    if (inner) rows.splice(inAt + 1, 0, { stage: 'inner', label: '내면의 구조', text: inner });
    // ② 양면성과 반전 — 갈등과 약점 뒤, 운이 바꾸는 것 앞
    // 수식 문단 앞에 '알아보는 장면' 한 줄(premium-depth-scenes.js) — 이 사람에게 이미 나온 장면은 건너뛰고 다음 후보를 쓴 뒤, 없으면 장면 없이 문단만
    var SC = root.MantraPremiumDepthScenes, scenesUsed = [];
    var sceneFor = function (m) {
      var list = SC ? SC.candidates(id, m.t) : [];
      for (var i = 0; i < list.length; i++) { if (pf.young && ADULT_RE.test(list[i])) continue; var s = dd(list[i]); if (s) { scenesUsed.push(m.t); return s; } }
      return '';
    };
    var mods = pickMods(id, pf, c.pick, c.ch), modRows = mods.map(function (m, k) { var body = dd(m.text), sc = body ? sceneFor(m) : ''; return { stage: k ? 'combo' : 'twist', label: k ? '함께 보는 조건' : '양면성과 반전', text: body ? (sc ? sc + ' ' + body : body) : '' }; }).filter(function (r) { return r.text; });
    var ci = at('inner'); if (ci < 0) ci = at('conflict'); if (ci < 0) ci = at('life');
    Array.prototype.splice.apply(rows, [ci + 1, 0].concat(modRows));
    // ③ 내게 맞는 한 가지 + 다음 장 — 맨 끝
    var key = !workOff(id, pf) && !(id === 'timeline_love_05' && pf.yongG === pf.dom) && pf.yongG && D.KEY[id] ? D.KEY[id][pf.yongG] || '' : '';
    if (key && pf.young && ADULT_RE.test(key)) key = '';
    var bridge = !workOff(id, pf) && D.BRIDGE[id] || '';
    if (bridge && pf.young && ADULT_RE.test(bridge)) bridge = '';
    // 2026-12-05: 한 가지 문장이 앞 장과 겹쳐 빠지면 이음 문장만 '내게 맞는 한 가지' 이름표 아래 남던 것 — 그때는 이름표를 '이어서 읽기'로
    var keyT = key ? dd(key) : '', bridgeT = bridge ? dd(bridge) : '', tail = [keyT, bridgeT].filter(Boolean).join(' ');
    if (tail) rows.push({ stage: 'key', label: keyT ? '내게 맞는 한 가지' : '이어서 읽기', text: tail });
    var evd = res.evidence || { lines: [], terms: [], conds: [] }, extra = [];
    if (mods.length) extra.push('함께 본 조건: ' + mods.map(function (m) { return pf.tensions[m.t].map(function (t) { return c.P.tags[t]; }).join(' · '); }).join(' / ') + '.');
    if (pf.yongG) extra.push('필요한 기운: ' + EL_PLAIN[pf.yong] + '(' + ['목', '화', '토', '금', '수'][pf.yong] + ') — 원국 안에 ' + pc(pf.yongPct) + '.');
    var out = {}; Object.keys(res).forEach(function (k) { out[k] = res[k]; });
    out.rows = rows; out.evidence = { lines: (evd.lines || []).concat(extra), terms: evd.terms || [], conds: evd.conds || [] };
    out.premium = { version: VERSION, dataVersion: D.version, profile: PROFILE_V, tensions: Object.keys(pf.tensions), mods: mods.map(function (m) { return m.id; }), scenes: scenesUsed, base: !!base, key: key ? pf.yongG : null };
    return out;
  }

  var api = { version: VERSION, on: on, setRemote: setRemote, covers: covers, apply: apply, profile: profile, pickMods: pickMods, TENSIONS: Object.keys(T) };
  R.PremiumDepth = api; root.MantraPremiumDepth = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
