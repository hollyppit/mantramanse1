/* 특기 상세풀이 블록(2026-11-26) — 만세력 '나의 특기'(/weapon.js MantraWeapon)와 같은 판정을 운명의 타임라인 유료 장에 주제별로 붙인다.
   · 공통 데이터: MantraWeapon.analyze(원국 판정) · MantraWeapon.timeline(대운·세운·월운 활성도·유리도). 이 파일은 계산하지 않고 주제별로 골라 쓴다.
     활성도와 유리도(엔진 흐름 등급)는 따로 보여 주고 합치지 않는다. 운세 점수·용신·격국·합충 계산 불변.
   · 주제별 역할(같은 설명을 반복하지 않기):
       종합(self)   특기의 정체·형성 근거·보조 특기·과잉·장기 환경·대운 발현 — 형성 근거는 이 주제에만
       재물(wealth) 특기와 재성의 관계(같은 개념 아님)·수익 구조·강점·주의·세운/월운
       커리어(career) 직업적 특기·업무 방식·조직/독립·기존 관성·식상·재성 비율과 함께·리더십·이직 기준·대운/세운
       인연(love)   관계에서의 특기·표현·소통·과잉·상대와의 상호작용·배우자 자리 사실(단정 없음)·대운/세운
       개운(remedy) 강화 루틴·보조 특기·과잉 조절·부족한 기능 보완(용신 쪽 십성)·현재 대운/올해/다음 달들
     건강·사고수·전생 장에는 붙이지 않는다(설정에서도 고를 수 없음).
   · 장 연결: 질문(장)별 설정 rows — 기본값 DEFAULT_ROWS, 관리자 설정(/api/weapon-links, KV weapon:links)이 있으면 그것을 쓴다.
     설정 항목: on · topic · use{first,second,power,overlap,rootExp,tenGod,daeun,seun,wolun,activation,favor}. 장 ID·질문·결제는 건드리지 않는다.
     reading-feature.js SPEC 에 custom:'wp:<장 ID>' 조각을 더하고, reading-feature.js 가 render 로 넘긴다.
   · 특기가 없거나 미확정이면 종합풀이에만 짧은 안내, 다른 주제는 블록을 생략한다. 시간 모름은 /weapon.js 가 시주 근거를 쓰지 않는다.
   · 공개 스위치: /api/luck-flags weaponChapters(기본 꺼짐). 로컬·미리보기 주소에서는 ?mantraFlags=weaponChapters
   · 검증: node tests/weapon-chapters-sim.cjs */
(function (root) {
  'use strict';
  var R = root.ReportV2 = root.ReportV2 || {};
  var VERSION = 'weapon-chapters-20261127-axes';
  var TOPICS = ['self', 'wealth', 'career', 'love', 'remedy'], TOPIC_K = { self: '종합풀이', wealth: '재물운', career: '커리어운', love: '인연운', remedy: '개운법' };
  var SCOPES = ['daeun', 'seun', 'wolun'], SCOPE_K = { daeun: '대운', seun: '세운', wolun: '월운' };
  var AX_SCOPES = ['peak', 'year', 'month'], AX_K = { peak: '전성기 대운', year: 'TOP 3 해', month: 'TOP 3 달' };
  var USE_KEYS = ['first', 'second', 'power', 'overlap', 'rootExp', 'tenGod', 'daeun', 'seun', 'wolun', 'activation', 'favor'];
  var USE_K = { first: '1순위 특기', second: '2순위 특기', power: '오행 세력', overlap: '병존·간여지동 근거', rootExp: '통근·투간 근거', tenGod: '십성 작용', daeun: '대운', seun: '세운', wolun: '월운', activation: '특기 발현도·활용 유리도', favor: '흐름 등급' };
  var BLOCKED = /^timeline_(health|creative)_|^timeline_self_(3[56]|h\d+)$/;   // 건강·사고수(health_*, self_35, 건강 상세 self_h1~6)·전생(creative_*, self_36) 장
  var u = function (o) { var r = {}; USE_KEYS.forEach(function (k) { r[k] = !!(o && o[k]); }); return r; };
  var ALL = { first: 1, second: 1, power: 1, overlap: 1, rootExp: 1, tenGod: 1, activation: 1, favor: 1 };
  var mix = function (a, b) { var r = {}; for (var k in a) r[k] = a[k]; for (var j in b) r[j] = b[j]; return r; };
  // 기본 연결(지시문 10절 표): 종합=전체 특기·대운·세운 / 재물=특기+재성·대운·세운·월운 / 커리어=특기+직업 십성·대운·세운·월운 / 인연=특기+관계 십성·대운·세운 / 개운=보완·현재 대운·세운·월운
  var DEFAULT_ROWS = {
    timeline_self_25: { on: true, topic: 'self', use: u(mix(ALL, { daeun: 1, seun: 1 })) },
    timeline_wealth_02: { on: true, topic: 'wealth', use: u(mix(ALL, { overlap: 0, rootExp: 0, daeun: 1, seun: 1, wolun: 1 })) },
    timeline_career_04: { on: true, topic: 'career', use: u(mix(ALL, { overlap: 0, rootExp: 0, daeun: 1, seun: 1, wolun: 1 })) },
    timeline_love_04: { on: true, topic: 'love', use: u(mix(ALL, { overlap: 0, rootExp: 0, power: 0, daeun: 1, seun: 1 })) },
    timeline_self_37: { on: true, topic: 'remedy', use: u(mix(ALL, { overlap: 0, rootExp: 0, daeun: 1, seun: 1, wolun: 1 })) },
    // 발현 그래프(view:'graph', 2026-11-26) — 이미 '시기'를 다루는 장에 단계 선 그래프 + 흐름 등급 띠 + 주제별 요약. 범위(scope)는 대운·세운·월운 중 하나
    timeline_self_20: { on: true, topic: 'self', view: 'graph', scope: 'daeun', use: u({ first: 1, second: 1, activation: 1, favor: 1, daeun: 1 }) },
    timeline_self_24: { on: true, topic: 'self', view: 'graph', scope: 'wolun', use: u({ first: 1, second: 1, activation: 1, favor: 1, wolun: 1 }) },
    timeline_wealth_14: { on: true, topic: 'wealth', view: 'graph', scope: 'seun', use: u({ first: 1, second: 1, activation: 1, favor: 1, seun: 1 }) },
    timeline_career_14: { on: true, topic: 'career', view: 'graph', scope: 'seun', use: u({ first: 1, second: 1, activation: 1, favor: 1, seun: 1 }) },
    timeline_love_14: { on: true, topic: 'love', view: 'graph', scope: 'seun', use: u({ first: 1, second: 1, activation: 1, favor: 1, seun: 1 }) },
    // 바람·기량·결과 블록(view:'axes', 2026-11-27) — 흐름 점수로 고른 시기(전성기 대운·TOP 3 해·달)는 그대로 두고, 같은 시기의 특기 발현도(기량)·활용 유리도(결과)를 겹쳐 다섯 갈래로 읽는다
    timeline_self_peak: { on: true, topic: 'self', view: 'axes', scope: 'peak', use: u({ first: 1, activation: 1, favor: 1, daeun: 1 }) },
    timeline_wealth_06: { on: true, topic: 'wealth', view: 'axes', scope: 'year', use: u({ first: 1, activation: 1, favor: 1, seun: 1 }) },
    timeline_wealth_10: { on: true, topic: 'wealth', view: 'axes', scope: 'month', use: u({ first: 1, activation: 1, favor: 1, wolun: 1 }) },
    timeline_career_08: { on: true, topic: 'career', view: 'axes', scope: 'year', use: u({ first: 1, activation: 1, favor: 1, seun: 1 }) },
  };
  var BANNED = /반드시|무조건|성공합니다|성공할 거예요|성공 확률|대박|보장|틀림없|천재|돈을 법니다|수익이 납니다|결혼합니다|결혼하게 됩니다|건강해집니다|병이|진단|월 \d+만/;
  var WD = function () { return root.MantraWeaponData; }, W = function () { return root.MantraWeapon; };
  var DD = function () { return R.WeaponChaptersData || (typeof require === 'function' ? require('./weapon-chapters-data.js') : null); };
  var EL_K = ['목', '화', '토', '금', '수'], EL_H = ['木', '火', '土', '金', '水'], GN = ['비겁', '식상', '재성', '관성', '인성'];
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  // 본문엔 비율 숫자 대신 높낮이 말(2026-12-09 규칙) — 20 이상 넉넉·10 미만 적음(조합 판정과 같은 기준)
  var lvW = function (v) { v = Number(v) || 0; return v >= 30 ? '넉넉해요.' : v >= 20 ? '보통이에요.' : v >= 10 ? '조금 모자라요.' : '적어요.'; };
  var bat = function (w) { var t = String(w).replace(/\([^)]*\)/g, '').replace(/[^가-힣]+$/, ''), c = t.charCodeAt(t.length - 1) - 0xAC00; return c >= 0 && c <= 11171 && c % 28 !== 0; };
  var J = { 은: function (w) { return w + (bat(w) ? '은' : '는'); }, 이: function (w) { return w + (bat(w) ? '이' : '가'); }, 을: function (w) { return w + (bat(w) ? '을' : '를'); }, 예요: function (w) { return w + (bat(w) ? '이에요' : '예요'); } };
  var fill = function (t, o) { return String(t).replace(/\{(\w+)\}/g, function (m, k) { return o[k] == null ? '' : o[k]; }); };

  // ── 설정 ──
  var cfg = { version: 0, rows: DEFAULT_ROWS };
  function sanitize(d) {
    var rows = {}; if (!d || typeof d !== 'object' || !d.rows || typeof d.rows !== 'object') return null;
    Object.keys(d.rows).forEach(function (id) {
      var r = d.rows[id]; if (!/^timeline_[a-z]+_[\w]+$/.test(id) || BLOCKED.test(id) || !r || TOPICS.indexOf(r.topic) < 0) return;
      rows[id] = { on: r.on !== false, topic: r.topic, use: u(r.use) };
      if (r.view === 'graph') { rows[id].view = 'graph'; rows[id].scope = SCOPES.indexOf(r.scope) >= 0 ? r.scope : 'seun'; }
      if (r.view === 'axes') { rows[id].view = 'axes'; rows[id].scope = AX_SCOPES.indexOf(r.scope) >= 0 ? r.scope : 'year'; }
    });
    return { version: Number.isInteger(d.version) ? d.version : 0, rows: rows };
  }
  function setConfig(d) { var s = sanitize(d); if (s) { cfg = s; inject(); } return cfg; }
  function rowsOf() { return cfg.rows; }

  // reading-feature.js SPEC 에 조각 더하기(장이 SPEC 에 없으면 장 제목 없이 새로 만든다). 꺼진 줄은 빼고, 이미 있는 조각은 중복으로 넣지 않는다.
  function inject() {
    var RF = R.ReadingFeature; if (!RF || !RF.SPEC) return false;
    Object.keys(RF.SPEC).forEach(function (id) { var sp = RF.SPEC[id]; if (sp && sp.parts) sp.parts = sp.parts.filter(function (p) { return !(p.custom && /^wp:/.test(p.custom)); }); });
    Object.keys(cfg.rows).forEach(function (id) {
      var r = cfg.rows[id]; if (!r.on) return;
      var sp = RF.SPEC[id] || (RF.SPEC[id] = { title: r.view === 'axes' ? '힘이 되는 기운 · ' + TOPIC_K[r.topic] : r.view === 'graph' ? '힘이 되는 기운의 흐름 · ' + TOPIC_K[r.topic] : '타고난 특기 · ' + TOPIC_K[r.topic], parts: [] });
      sp.parts = sp.parts.concat([{ custom: 'wp:' + id }]);
    });
    return true;
  }

  // ── 공통 재료 ──
  function base(H) {
    if (!H || !H.M || !H.ch || !W() || !WD()) return null;
    var A; try { A = W().analyze(H.M, H.ch); } catch (e) { return null; } if (!A || !A.ok) return null;
    var now = H.now || Date.now(), nowY = H.M.yearPillarAt ? H.M.yearPillarAt(now).sajuYear : new Date(now).getFullYear();
    var tl = null; try { tl = W().timeline(H.M, H.ch, { fromY: nowY, years: 10, wolY: nowY }); } catch (e) { tl = null; }
    // 유료 풀이는 1순위 특기 이야기라, 시기마다 '가장 켜지는 특기' 대신 1순위 특기의 활성도로 맞춘다(보조 특기 신호가 섞이지 않게)
    if (tl) ['daeun', 'seun', 'wolun'].forEach(function (k) { (tl[k] || []).forEach(prim); });
    var sure = A.weapons.length && A.status !== 'undetermined' && A.status !== 'complex';
    return { A: A, tl: tl, now: now, nowY: nowY, sure: sure, M: H.M, ch: H.ch, who: H.name || (H.sd && H.sd.name) || '' };
  }
  function prim(r) { if (r && r.acts && r.acts[0]) { r.best = r.acts[0]; if (W().readPair) r.read = W().readPair(r.best, r.favor); } return r; }
  // 전성기 순위용(2026-11-28): 대운 시작 연도 → 1순위 특기 기량. 스위치가 꺼졌거나 특기 미확정이면 null(전성기 장은 바람 점수만으로 고른다)
  function daeunBlades(M, ch, now) {
    if (!API.on || !M || !ch || !W() || !W().daeunBlades) return null; return W().daeunBlades(M, ch);   // 규칙은 /weapon.js daeunBlades 하나(만세력 전성기 표시와 공용)
  }
  // ── 바람·기량·결과(2026-11-27) — 운 흐름 = 바람, 특기 발현도 = 기량, 활용 유리도 = 결과. 세 값은 따로 두고 갈래 이름만 붙인다(점수 합산 없음) ──
  function bladeOf(a) { return !a ? null : /strong|on|shaky/.test(a.level) ? 'sharp' : a.level === 'sup' ? 'mid' : a.level === 'quiet' ? 'dull' : 'blocked'; }
  function axesOf(a, windK) {
    var b = bladeOf(a); if (!b || !windK) return null; var k = b === 'sharp' ? (windK === 'good' ? 'peak' : windK === 'care' ? 'push' : 'show') : (windK === 'good' ? 'cruise' : 'tune');
    var U = a.useFav, res = U ? (b === 'sharp' && (U.k === 'adj' || U.k === 'bad') ? 'heavy' : b !== 'sharp' && /good/.test(U.k) ? 'light' : '') : '';
    return { k: k, blade: b, wind: windK, res: res, resN: U ? U.n : '' };
  }
  /* 2026-12-07 커리어 전수 검토 ③: 04장(발휘기)·08장(돌파기)이 같은 해를 다르게 부르던 문제 — 일 주제의 해·달 바람은 모두 '일 흐름 지수'(Deep.scoreOf → ReadingText.tierOf) 한 가지로 */
  function careerFav(B, r, topic) {
    if (topic !== 'career' || !r || r.startAge != null) return r;
    var src = r.src; try { if (!src && r.year != null) src = (B.M.seunRange(B.ch, r.year, r.year) || [])[0]; else if (!src && r.startMs != null) { var yy = new Date(r.startMs + 9 * 3600e3).getUTCFullYear(); src = [yy - 1, yy].reduce(function (a, y) { return a.concat(B.M.wolun(B.ch, y) || []); }, []).filter(function (x) { return x.startMs === r.startMs; })[0]; } } catch (e) { src = null; }
    if (!src || !R.Deep || !R.Deep.scoreOf || !R.ReadingText || !R.ReadingText.tierOf) return r;
    var v = null; try { v = R.Deep.pct10(R.Deep.scoreOf(src)); } catch (e) { v = null; } if (!Number.isFinite(v)) return r;
    var t = R.ReadingText.tierOf(v), c = {}; for (var k in r) c[k] = r[k]; c.favor = { k: t.k, n: t.n, v: v }; return c;
  }
  function pickWeapons(B, use) { var w = B.A.weapons.slice(); var out = []; if (use.first && w[0]) out.push(w[0]); if (use.second && w[1]) out.push(w[1]); return out; }
  function wTitle(w) { return EL_K[w.el] + '(' + EL_H[w.el] + ') — ' + WD().el[w.el].title; }
  function curIdx(list, now) { var c = -1; (list || []).forEach(function (r, i) { if (r && r.startMs <= now) c = i; }); return c; }
  // 시기 한 줄: [시기] 활성도 · 유리도 — 주제 렌즈 문장 · 활용 방향 · 지원/제약
  function periodLine(B, r, label, topic, use, w) {
    if (!r || !r.best) return '';
    r = careerFav(B, r, topic);   /* 2026-12-07 커리어 ③: 해·달 바람은 그래프·08장과 같은 일 흐름 지수 */
    var a = r.best, wd = WD(), d = DD(), bits = [], yf = W().yongFlow ? W().yongFlow(B.ch, r) : null;
    if (yf) bits.push('힘이 되는 기운 ' + YN[yf.k]);
    if (use.activation) bits.push('타고난 특기 ' + a.levelK);
    var U = a.useFav; if (use.activation && U) bits.push('활용 유리도 ' + U.n);   // 5판: 강해진 특기를 쓰는 게 명식 전체에 득인가(발현도·흐름 등급과 따로)
    if (use.favor && r.favor) bits.push('흐름 ' + r.favor.n);
    var qx = !yf && use.activation && use.favor && r.favor && d.axes ? axesOf(a, r.favor.k) : null; if (qx) bits.push('→ ' + d.axes.name[qx.k]); if (yf && use.activation) bits.push('→ ' + W().yongName(a, yf)[0]);   // 바람(흐름)·기량(발현도)로 본 갈래
    // 8판: 시기별 핵심 역량(운이 원국과 실제로 맞물려 켜는 힘) — 타고난 특기와의 관계(강화·보완·전환)
    var cp = use.activation && r.core && r.core.pick, cpk = cp ? cp.rel : (use.activation && r.core ? 'none' : '');
    if (cp) bits.push('시기 역량 ' + EL_K[cp.el] + '(' + cp.groupName + ')·' + cp.relK);
    var cls = /strong|on|shaky/.test(a.level) ? 'on' : /sup|quiet/.test(a.level) ? 'prep' : 'guard';   // 활성도 단계에 맞는 문장(조용한 때를 '좋은 때'로 읽지 않게)
    // 2판(2026-11-26): 주제 × 작용 유형(강화·지원·발산·조정·조용함) + 주제 × 들어오는 십성 — 같은 해라도 주제마다, 해마다 다른 풀이
    var typ = !a.types.length ? 'quiet' : (a.types.indexOf('adjust') >= 0 && cls !== 'on') ? 'adjust' : a.types[0];
    var lens = topic === 'remedy' ? d.remedy.now[r.read] : topic === 'self' ? d.selfType[typ] : d.typeLens[topic][typ];
    if (B.seenLens) { if (B.seenLens[topic + lens]) lens = ''; else B.seenLens[topic + lens] = 1; }   // 같은 블록 안에서 같은 문장 반복 안 함
    var P = d.period[topic];   // 주제마다 다른 말로 — 같은 시기라도 주제 사이에 같은 문장이 나오지 않게
    var dir = use.tenGod ? ' ' + d.useLens[topic][a.use.group] + '(운 천간 ' + a.use.tg + ').' : '';
    if (dir && B.seenLens) { var ug = 'g' + a.use.group; if (B.seenLens[ug]) { dir = ' ' + fill(d.contUse[topic], { tg: a.use.tg }); var uk = 'u' + dir.replace(/\s?\(운 천간 [^)]{1,4}\)/g, ''); if (B.seenLens[uk]) dir = ''; else B.seenLens[uk] = 1; } else B.seenLens[ug] = 1; }   // 같은 십성 묶음이 다시 오면 '이어져요' 한 줄로
    var rk = (a.roles.stem || '—') + '|' + (a.roles.branch || '—');   // 지원(용신 역할)은 앞 줄과 같으면 생략
    var sup = use.tenGod && (a.roles.stem || a.roles.branch) && !(B.seenLens && B.seenLens['r' + rk]) ? ' ' + fill(P.sup, { s: a.roles.stem || '—', b: a.roles.branch || '—' }) : ''; B.lastRole = rk; if (B.seenLens) B.seenLens['r' + rk] = 1;
    var cc = a.constraints.filter(function (c) { return !(B.seenLens && B.seenLens['c' + c]) && !(topic === 'self' && /이미 많은 쪽/.test(c)); })[0];   // 같은 제약은 블록 안에서 처음 한 번만
    var cfn = cp ? (WD().card && WD().card.fn ? WD().card.fn[cp.group] : cp.groupName) : '', cls2 = cpk && d.coreLens ? fill(d.coreLens[topic][cpk] || '', { f: cfn }) : '';
    if (cls2 && B.seenLens) { if (B.seenLens['k' + cls2]) cls2 = ''; else B.seenLens['k' + cls2] = 1; }   // 같은 블록 안에서는 바뀔 때만
    var ufc = U && use.activation && d.ufLens ? (/good/.test(U.k) ? 'good' : U.k === 'mid' ? 'mid' : 'bad') : '', ufs = ufc ? d.ufLens[topic][ufc] : '';
    if (ufs && B.seenLens) { if (B.seenLens['f' + ufs]) ufs = ''; else B.seenLens['f' + ufs] = 1; }   // 활용 유리도 문장은 바뀔 때만
    var con = cc ? ' ' + fill(P.con, { c: cc }) : ''; if (cc) { B.hasCon = true; if (B.seenLens) B.seenLens['c' + cc] = 1; }
    // 2026-12-04 가독성: 지표 나열(발현도·유리도·시기 역량·간지) 대신 시기 이름 + 갈래 칩 하나 + 흐름, 본문 속 '(운 천간 ○○)' 괄호는 뺀다. 지표는 title 로만 남긴다
    var chip = qx ? d.axes.name[qx.k] : '', sub = qx && d.axes.mean ? d.axes.mean[qx.k] : use.favor && r.favor ? '흐름 ' + r.favor.n : '';   // 2026-12-06 칩 두 개(돌파기·흐름 조심) 대신 갈래 이름 + 뜻 한 줄
    if (sup) bits.push(sup.trim());   // 천간·지지 용신 역할 문장은 화면에서 빼고 title 로만(2026-12-04)
    if (con && /[一-鿿]/.test(con)) { bits.push(con.trim()); con = ''; }   // '午午자형' 같은 한자 구조 이름 제약도 title 로만
    // 2026-12-06 한 줄에 '돈 쪽에선 …'이 서너 번 겹치던 것: 첫 문장 + 한 문장까지만, 두 번째부터 주제 머리말은 뺀다. 문장이 모자라면 갈래별 해 볼 일(tip)
    var strip = function (t) { return String(t || '').replace(/\s?\(운 천간 [^)]{1,4}\)/g, '').trim(); }, PFX = /^(돈 쪽에선|돈 문제에선|일에선|일 쪽에선|관계에선|관계 쪽에선) /;
    var head = strip(lens), more = [strip(dir), strip(cls2), strip(ufs)].filter(Boolean);
    var picked = [head].concat(more.slice(0, head ? 1 : 2)).filter(Boolean).map(function (t, i) { return i ? t.replace(PFX, '') : t; });
    var tip = qx && d.axes.tip && d.axes.tip[topic] ? d.axes.tip[topic][qx.k] : '';
    if (picked.length < 2 && tip && !(B.seenLens && B.seenLens['t' + tip])) { picked.push(tip); if (B.seenLens) B.seenLens['t' + tip] = 1; }
    var say = picked.concat(con ? [strip(con)] : []).join(' ').trim();
    return '<li data-gz="' + esc(r.gz || '') + '" title="' + esc(bits.join(' · ')) + '"><b>' + esc(label) + '</b>' + (chip ? ' <span class="wc-chip">' + esc(chip) + '</span>' : '') + (sub ? ' <span class="dp-mi">' + esc(sub) + '</span>' : '') + '<br>' + esc(say) + '</li>';
  }
  function timingBlock(B, topic, use, w) {
    var tl = B.tl, d = DD(); if (!tl || !w) return '';
    B.seenLens = {}; B.lastRole = null; B.hasCon = false; var lines = [], on = function (r) { return r && r.best && /strong|on|shaky/.test(r.best.level); };
    if (use.daeun) {
      var di = curIdx(tl.daeun, B.now), cur = tl.daeun[di];
      if (cur) lines.push(periodLine(B, cur, '지금 10년 운(' + (cur.startAge) + '세~)', topic, use, w));
      var nx = topic !== 'remedy' ? tl.daeun.slice(di + 1).filter(function (r) { return on(r) && r.startAge <= 80; })[0] : null;   // 2026-12-06 95세처럼 너무 먼 시기는 빼기   // 다음 발현 대운은 가까운 해·달 뒤에(시간 순서)
    }
    if (use.seun) {
      if (topic === 'remedy') { var cs = tl.seun.filter(function (r) { return r.year === B.nowY; })[0]; if (cs) lines.push(periodLine(B, cs, '올해 ' + cs.year + '년', topic, use, w)); }
      else tl.seun.filter(on).slice(0, topic === 'self' ? 2 : 3).forEach(function (r) { lines.push(periodLine(B, r, r.year + '년', topic, use, w)); });
    }
    if (use.wolun) {
      var wi = Math.max(0, curIdx(tl.wolun, B.now)), ms = tl.wolun.slice(wi + 1, wi + 7);
      var pick = topic === 'remedy' ? ms.slice(0, 3) : ms.filter(on).slice(0, 2);
      var md = function (t) { var x = new Date(t + 9 * 3600e3); return (x.getUTCMonth() + 1) + '월 ' + x.getUTCDate() + '일'; };   // 2026-12-06 사주 달(절기)이라 '12월인데 11월?' 혼동 — 양력 날짜로
      pick.forEach(function (r) { var nxm = tl.wolun[tl.wolun.indexOf(r) + 1]; lines.push(periodLine(B, r, r.startMs != null ? md(r.startMs) + (nxm && nxm.startMs ? '~' + md(nxm.startMs - 864e5) : '부터 한 달') : r.month + '월(' + r.termName + ')', topic, use, w)); });
    }
    if (use.daeun && nx) lines.push(periodLine(B, nx, '다음에 특기가 살아나는 10년 운(' + nx.startAge + '세~, ' + nx.startYear + '년부터)', topic, use, w));
    lines = lines.filter(Boolean); if (!lines.length) return '';
    return '<h4>' + esc(d.timing[topic]) + '</h4><ul class="dp-ul">' + lines.join('') + '</ul>' + (B.hasCon ? '<p>' + esc(d.conTail[topic]) + '</p>' : '') + ((use.activation && use.favor && topic === 'self') ? '<p class="dp-mi">' + esc(d.selfFoot.axes) + '</p>' : '');
  }
  function formationPlain(B, w, use) {
    var d = DD().selfPlain, P = { year: '년', month: '월', day: '일', hour: '시' }, out = [];
    if (use.power) out.push(fill(d.power, { el: EL_K[w.el] + '(' + EL_H[w.el] + ')', pct: w.pct, rank: w.rank === 1 ? '가장' : w.rank + '번째로' }));
    if (use.rootExp) {
      out.push(fill(d.exposed, { list: w.stems.map(function (x) { return P[x.pos] + '간 ' + x.ch + '(' + x.tg + ')'; }).join(', ') }));
      var seen = {}, rl = w.roots.filter(function (r) { var k = r.pos; if (seen[k]) return false; seen[k] = 1; return true; }).map(function (r) { return P[r.pos] + '지 ' + r.ch + ' 속 ' + r.hs; });
      if (rl.length) out.push(fill(w.cond.deepRoot ? d.rootDeep : d.rootLight, { list: rl.join(', ') }));
      if (w.season) out.push(fill(d.season[/왕|상/.test(w.season) ? 'good' : w.season === '휴' ? 'mid' : 'low'], { st: w.season }));
    }
    if (use.overlap) {
      w.ganyeo.forEach(function (g) { out.push(fill(d.ganyeo, { pos: P[g.pos], gz: g.gz })); });
      w.byeongjon.stem.concat(w.byeongjon.branch).forEach(function (b) { out.push(fill(d.byeong, { ch: b.ch, n: b.pos.length, adj: d.byeongAdj[b.adj ? 'near' : 'far'] })); });
    }
    if (use.rootExp) {
      w.stems.forEach(function (x) { var nm = x.bound.concat(x.clash); if (nm.length) out.push(fill(d.bound, { pos: P[x.pos], ch: x.ch, names: nm.join('·') })); });
      w.rootClash.forEach(function (r) { if (r.chung.length) out.push(fill(d.rootChung, { pos: P[r.pos] })); });
      var oth = {}; w.rootClash.forEach(function (r) { r.other.forEach(function (n) { oth[n] = 1; }); }); var on = Object.keys(oth);
      if (on.length) out.push(fill(d.rootOther, { names: on.slice(0, 3).join('·') }));
    }
    return out.length ? '<ul class="dp-ul">' + out.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '';
  }
  function fitLine(B, w) {
    var d = DD().fit, st = B.A.strength, zone = st.zone, help = Math.round(st.help), drain = w.group >= 1 && w.group <= 3;
    var k = /신약|태약|극약/.test(zone) ? (drain ? 'weakDrain' : 'weakHelp') : /신강|태강|극왕/.test(zone) ? (drain ? 'strongDrain' : 'strongHelp') : 'even';
    return fill(d[k], { zone: zone, help: help });
  }
  function evidence(w, use) {
    var keep = (w.reasons || []).filter(function (t) {
      if (/병존|간여지동/.test(t)) return use.overlap;
      if (/투간|통근|뿌리/.test(t)) return use.rootExp;
      if (/^.\s?세력/.test(t)) return use.power;
      return true;
    });
    return keep.length ? '<ul class="dp-ul">' + keep.map(function (t) { return '<li>' + esc(t.replace(/^[○×△·]\s?/, '')) + '</li>'; }).join('') + '</ul>' : '';
  }
  var sec = function (cap, lead, body, mi) { return '<section class="dp-embed dp dp-wp"><div class="cap">' + esc(cap) + '</div>' + (lead ? '<p class="lead">' + lead + '</p>' : '') + (body || '') + (mi ? '<p class="dp-mi">' + esc(mi) + '</p>' : '') + '</section>'; };

  // ── 주제별 블록 ──
  function selfBlock(B, use) {
    var A = B.A, wd = WD(), d = DD();
    if (!B.sure) {
      if (A.status === 'undetermined') return sec('나의 핵심 특기', esc(fill(d.none.undetermined, { cand: A.candidates.map(function (e) { return EL_K[e]; }).join('·') || '없음' })), '', wd.disclaimer);
      return sec('나의 핵심 특기', esc(d.none.self), A.hiddenPow.length ? '<p>' + esc('속에 넉넉히 있는데 겉으로 안 보이는 힘(' + A.hiddenPow.map(function (e) { return EL_K[e]; }).join('·') + ')도 있어요. 평소엔 나도 모르다가, 때가 되면 "나한테 이런 면이 있었나" 싶게 나와요.') + '</p>' : '', wd.disclaimer);
    }
    var ws = pickWeapons(B, use); if (!ws.length) return null; var w = ws[0], g = w.group;
    var lead = esc(J.은('특기') + ' ') + '<b>' + esc(wTitle(w)) + '</b>' + esc('이에요. ' + wd.el[w.el].strengths.join('·') + ' 같은 일을 남들보다 쉽게 해내요.');
    var body = '';
    if (use.power || use.rootExp || use.overlap) body += '<h4>' + esc('이걸 특기로 본 이유') + '</h4>' + formationPlain(B, w, use);   // 2판: 실제 글자·자리를 쉬운 문장으로
    if (use.tenGod) body += '<h4>' + esc('평소에 이렇게 나와요') + '</h4><p>' + esc('당신이 잘 쓰는 건 ' + J.예요(wd.elGroup[w.el][g]) + '. ' + (w.tgs.length ? '사람들 눈에는 ' + J.이(w.tgs.map(function (t) { return wd.tg[t]; }).join(', ')) + ' 먼저 보여요.' : '')) + '</p>';
    if (ws[1]) { var v = ws[1]; body += v.link ? '<h4>' + esc('특기를 거들어 주는 힘') + '</h4><p>' + esc('두 번째로 잘하는 건 ' + wTitle(v) + '이에요. 특기로 시작한 일을 ' + J.이(wd.elGroup[v.el][v.group]) + ' 이어받아 끝까지 가게 해 줘요.') + '</p>' : '<h4>' + esc('보조 특기와의 결합') + '</h4><p>' + esc('두 번째로 잘하는 건 ' + wTitle(v) + '이에요. 특기만으로 안 풀릴 때 ' + J.이(wd.elGroup[v.el][v.group]) + ' 옆에서 거들어 줘요.') + '</p>'; }   // 6판: 생으로 이어지는 2순위는 '보조 역량'
    // 3판: 능력의 발현 조합(짝 십성) — 같은 십성이라도 짝에 따라 드러나는 형태가 다르다
    var ps = w.partners || [], GNV = ['비겁', '식상', '재성', '관성', '인성'], pk = function (a, b) { return Math.min(a, b) + '-' + Math.max(a, b); };
    if (use.tenGod) {
      var pl = ps.map(function (p) { var P = wd.pair[pk(g, p.group)]; if (!P) return ''; var bad = p.tone === 'bad' && P.tension; return '<li><b>' + esc(P.name) + '</b> ' + esc((bad ? P.tension : P.desc) + (bad ? '' : ' ' + wd.forms[g][p.group] + ' 같은 일에서 빛나요.')) + '</li>'; }).filter(Boolean);
      body += '<h4>' + esc('다른 재주와 만나면') + '</h4>' + (pl.length ? '<ul class="dp-ul">' + pl.join('') + '</ul>' : '<p>' + esc('특기 하나가 혼자 튀는 편이에요. 이것저것 섞기보다 그 하나를 깊게 파는 게 빨라요.') + '</p>');
    }
    body += '<h4>' + esc('지나치면 이렇게 돼요') + '</h4><p>' + esc(wd.el[w.el].overLine + ' ' + d.self.distort[g]) + (/기신|구신/.test(w.role || '') ? esc(' 당신은 이 힘이 이미 넘치는 편이라 더 조심해야 해요.') : '') + '</p>';
    body += '<h4>' + esc('오래 잘하려면') + '</h4><p>' + esc(fitLine(B, w) + ' ' + d.self.grow[g]) + '</p>';   // 강약과 특기의 관계 + 십성별 키우는 환경
    body += timingBlock(B, 'self', use, w);
    var hk = A.provisional && A.hourKeep, pv = hk ? (hk.keep >= hk.of ? wd.statusNote.provisional : wd.statusNote.provisionalSome.replace('{k}', hk.keep)) + ' ' : '';   // 시간 모름: 종합풀이에만 한 번
    var mi = pv + (A.yong ? (A.yong.isWeapon ? '잘하는 일을 할수록 생활도 편해지는 사주예요.' : /기신|구신/.test(w.role || '') ? '잘하는 일이라고 쉬지 않고 하면 탈이 나요. 일부러라도 쉬는 날을 두세요.' : '잘하는 것과 부족해서 채워야 할 것이 달라요. 특기는 특기대로 쓰고, 부족한 건 생활 습관으로 채우세요.') + ' ' : '') + fill(d.selfFoot.conf, { c: wd.confidence[w.confidence].replace('판정 근거 ', '') });
    return sec(A.label === '잠정 특기' ? '보조 · 타고난 특기(잠정)' : '보조 · 타고난 특기', lead, body, mi);
  }
  // 2026-12-31(사용자): 재물·직업은 힘이 되는 기운(오행)을 앞세우고 타고난 특기는 보조
  var YN = { hi: '좋음', mid: '보통', lo: '약함' }, ELW = ['나무', '불', '흙', '쇠', '물'];
  function power(B) { var X = root.MantraElementStrategy; if (!X || !X.YONG_WORK) return null; var n; try { n = X.natal(B.M, B.ch); } catch (e) { return null; } return n && n.core ? { el: n.core.el, name: ELW[n.core.el], w: X.YONG_WORK[n.core.el] } : null; }
  function powerBody(P, lens) {
    var out = lens === 'career' ? '<p>' + esc(P.w.why) + '</p>' : '';
    if (lens === 'career') out += '<ul class="dp-ul">' + P.w.kinds.map(function (k) { return '<li><b>' + esc(k[0]) + '</b> — ' + esc(k[2] + '. 예: ' + k[1]) + '</li>'; }).join('') + '</ul>';
    return out;
  }
  var subHead = '<h4>' + '보조 · 타고난 특기' + '</h4>';
  function wealthBlock(B, use) {
    if (!B.sure) return null; var ws = pickWeapons(B, use); if (!ws.length) return null;
    var w = ws[0], g = w.group, wd = WD(), d = DD(), dEl = B.M.stemEl(B.ch.pillars.day.s), jEl = (dEl + 2) % 5, jf = B.A.facts[jEl];
    var st = jf.cond.force ? 'strong' : jf.cond.exposed ? 'exposed' : jf.roots.length ? 'hidden' : 'weak';
    var lead = esc('돈 버는 데 쓰는 특기는 ') + '<b>' + esc(EL_K[w.el] + ' · ' + wd.el[w.el].title) + '</b>' + esc('이에요. ' + d.wealth.relation[g]);
    var P0 = power(B), body = '';
    if (P0) { body = powerBody(P0, 'wealth') + '<p>' + esc('돈을 벌 때도 ' + P0.w.line + '에 가까울수록 힘이 덜 들어요.') + '</p>' + subHead + '<p>' + lead + '</p>'; lead = esc('돈 버는 데 가장 힘이 되는 건 ') + '<b>' + esc(P0.name + ' 기운') + '</b>' + esc('이에요. ' + P0.w.line + '이에요.'); }
    if (use.power) body += '<p>' + esc(fill(d.wealth.jaeLine, { el: EL_K[jEl] + '(' + EL_H[jEl] + ')', pct: jf.pct, state: d.wealth.jaeState[st], w: EL_K[w.el] })) + '</p>';
    // 2판(2026-11-26): 특기 십성 × 재성 실제 세력(또는 강약) + 엔진이 성립으로 판정한 재물 구조
    var W2 = d.wealth2, zone = B.A.strength.zone, zk = /신약|태약|극약/.test(zone) ? 'weak' : /신강|태강|극왕/.test(zone) ? 'strong' : 'even';
    var jl = jf.pct >= 20 ? 'strong' : jf.pct < 10 ? 'weak' : null, rm = W2.relMod[g];
    var relX = g === 2 ? rm[zk + 'Body'] : jl ? fill(rm[jl], { pct: jf.pct }) : '';
    var pats = ((B.ch.patterns && B.ch.patterns.list) || []).filter(function (p) { return W2.pattern[p.name] && p.status !== '불성립'; }).map(function (p) { return W2.pattern[p.name]; });
    if (relX || pats.length) body += '<p>' + esc([relX].concat(pats.slice(0, 1)).filter(Boolean).join(' ')) + '</p>';
    var wps = (w.partners || []).filter(function (p) { return p.tone !== 'bad'; }), pkw = function (a, b) { return Math.min(a, b) + '-' + Math.max(a, b); }, mlist = wps.map(function (p) { var P = wd.pair[pkw(g, p.group)]; return P ? P.name + ': ' + P.money : ''; }).filter(Boolean);
    body += '<h4>' + esc('이렇게 버는 게 맞아요') + '</h4><p>' + esc(d.wealth.mode[g] + ' 같은 쪽이 잘 맞아요.' + (mlist.length ? ' ' + mlist.join(' ') : '')) + '</p>';
    body += '<h4>' + esc('직장·사업·투자에서는') + '</h4><p>' + esc(d.wealth.edge[g] + (ws[1] ? ' 부수입으로는 ' + J.을(d.wealth.mode[ws[1].group].split(' — ')[0]) + ' 하나 더 해 봐도 좋아요.' : '')) + '</p><ul class="dp-ul">' + W2.arena[g].map(function (t, i) { return '<li><b>' + esc(W2.arenaK[i]) + '</b> — ' + esc(t) + '</li>'; }).join('') + '</ul>';
    body += timingBlock(B, 'wealth', use, w);
    body += '<h4>' + esc('돈 앞에서 조심할 것') + '</h4><p>' + esc(d.wealth.caution[g] + ' ' + fill(W2.overTail, { o: wd.el[w.el].over.replace(' · ', '·') })) + '</p>';
    body += '<h4>' + esc('길게 보면') + '</h4><p>' + esc(W2.strat[g] + '. ' + W2.stratMod[zk]) + '</p>';
    return sec(P0 ? '나에게 힘이 되는 기운과 버는 법' : '경제활동의 특기', lead, body, '돈을 얼마 번다고 약속하는 풀이가 아니에요. 나에게 맞는 버는 방법을 고를 때 참고하세요.');
  }
  function careerBlock(B, use) {
    if (!B.sure) return null; var ws = pickWeapons(B, use); if (!ws.length) return null;
    var w = ws[0], g = w.group, wd = WD(), d = DD(), G = B.ch.weights.groups.map(function (x) { return Math.round(x * 10) / 10; });
    var lead = esc('일할 때 당신은 ') + '<b>' + esc(d.career.type[g] + '(' + EL_K[w.el] + ')') + '</b>' + esc('이에요.');
    var P0 = power(B), body = '';
    if (P0) { body = powerBody(P0, 'career') + subHead + '<p>' + lead + '</p>'; lead = esc('일에서 가장 힘이 되는 건 ') + '<b>' + esc(P0.name + ' 기운') + '</b>' + esc('이에요. ' + P0.w.line + '이에요.'); }
    body += '<h4>' + esc('이렇게 일할 때 잘해요') + '</h4><p>' + esc(d.career.how[g]) + '</p>';
    var C2 = d.career2, P = null; try { P = B.M.careerProfile ? B.M.careerProfile(B.ch) : null; } catch (e) { P = null; }
    if (use.tenGod) {
      // 2판(2026-11-26): 특기 십성 g × 넉넉한(20% 이상) 직업 십성 k 조합 문장 — 다른 묶음이 없으면 같은 묶음, 그것도 없으면 '모두 적음'
      var rich = [3, 1, 2].filter(function (k) { return k !== g && G[k] >= 20; }).sort(function (a, b) { return G[b] - G[a]; });
      var ck = rich.length ? g + '-' + rich[0] : (G[g] >= 20 && C2.combo[g + '-' + g]) ? g + '-' + g : null;
      // 2026-11-28 직업 = 특기 × 쓰는 방식(/job-weapon.js, 만세력 SECTION 03 과 같은 판정). 모듈이 없으면 예전 조합 문장
      var JWm = root.MantraJobWeapon, jw = null; try { jw = JWm ? JWm.judge(B.M, B.ch, { n: 4 }) : null; } catch (e) { jw = null; }
      if (jw && jw.ok && jw.jobs.length && d.jobWay) { var JD = d.jobWay, wn = jw.weapon.elK + '(' + jw.weapon.title + ')', cj = function (a) { var t = a.join(', '), c = t.charCodeAt(t.length - 1) - 0xAC00; return t; };
        body += '<h4>' + esc(JD.title) + '</h4><p>' + esc(fill(JD.lead, { w: wn, a: jw.pick[0].name, b: jw.pick[1] ? jw.pick[1].name : '' }) + (jw.costly.length ? fill(JD.costly, { c: cj(jw.costly.map(function (x) { return x.name; })) }) : '')) + '</p>' + (jw.leadPlain ? '<p>' + esc(jw.leadPlain + jw.pick.filter(function (p) { return p.condPlain; }).map(function (p) { return ' ' + p.name + ': ' + p.condPlain + '.'; }).join('')) + '</p>' : '') + (jw.weaponNote ? '<p>' + esc(jw.weaponNote) + '</p>' : '') + '<ul class="dp-ul">' + jw.jobs.map(function (x) { return '<li><b>' + esc(x.name) + (x.role ? ' · 그중 ' + x.role.n : '') + '</b> — ' + esc((x.mat > 0 || !JD.item3 ? fill(JD.item, { w: jw.weapon.elK, verb: x.way.verb }) : fill(JD.item3, { verb: x.way.verb })) + (x.role ? '. ' + x.role.d : '') + (x.costNote ? ' ' + x.costNote : '')) + '</li>'; }).join('') + '</ul>'; }
      else body += '<h4>' + esc('일할 때 쓰는 세 가지 힘') + '</h4><p>' + esc(fill(d.career.mixLine, { g3: lvW(G[3]), g1: lvW(G[1]), g2: lvW(G[2]) }) + ' ' + (ck && C2.combo[ck] ? C2.combo[ck] : C2.comboNone)) + '</p>';
    }
    // 기존 직업 분석(엔진 careerProfile)과 맞춰 보기: 일하는 방식 축 · 앞선 직업 분야 · 업무 환경 — 서로 다르면 억지로 맞추지 않고 둘 다 살리는 자리를 제안
    if (P && P.workStyle) {
      var ax = [], ex = C2.expect[g] || {}, sameSaid = false;
      Object.keys(ex).forEach(function (k) {
        var a = P.workStyle[k]; if (!a) return; var side = a.value >= 50 ? a.left : a.right, v = Math.max(a.value, a.other);
        if (Math.abs(a.value - 50) < 5) { if (!sameSaid) { ax.push(fill(C2.axisMid, { l: a.left, r: a.right, lv: a.value, rv: a.other, want: ex[k] })); sameSaid = true; } }   // 반반에 가까우면 '같은 방향'이라 단정하지 않음
        else if (side === ex[k]) { if (!sameSaid) { ax.push(fill(C2.axisSame, { side: side, v: v })); sameSaid = true; } }
        else ax.push(fill(C2.axisDiff[k], { want: ex[k], side: side, v: v, bridge: C2.bridge[k][ex[k]] }));
      });
      var tops = (P.top || []).slice(0, 2).map(function (t) { return t.name; }).filter(Boolean);
      if (tops.length) ax.push(fill(C2.topLine, { list: tops.join(', '), how: jw && jw.ok && jw.pick[0] ? jw.pick[0].verb + ' 역할' : C2.topHow[g] }));   // 2026-11-28 직업 판정(특기 × 쓰는 방식)과 같은 방식으로
      var good = P.envSummary && P.envSummary.text && String(P.envSummary.text).replace(/편입니다.$/, '편이에요.').replace(/습니다.$/, '어요.'), bad = P.burdenEnvs && P.burdenEnvs[0] && P.burdenEnvs[0].name;
      if (good) ax.push(bad ? fill(C2.env, { good: good, bad: bad }) : fill(C2.envNoBad, { good: good }));
      if (ax.length) body += '<h4>' + esc('나에게 편한 일자리') + '</h4><ul class="dp-ul">' + ax.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>';
    }
    var cps = (w.partners || []).filter(function (p) { return p.tone !== 'bad'; }), pkc = function (a, b) { return Math.min(a, b) + '-' + Math.max(a, b); };
    if (cps.length && use.tenGod) body += '<h4>' + esc('다른 재주까지 쓰면') + '</h4><ul class="dp-ul">' + cps.map(function (p) { var P = wd.pair[pkc(g, p.group)]; return P ? '<li><b>' + esc(P.name) + '</b> — ' + esc(P.work) + '</li>' : ''; }).join('') + '</ul>';   // 3판: 같은 십성이라도 짝에 따라 일하는 형태가 다름
    body += '<h4>' + esc('같이 일할 때') + '</h4><p>' + esc(d.career.lead[g]) + '</p>';
    body += timingBlock(B, 'career', use, w);
    body += '<h4>' + esc('이직·승진을 고민할 때') + '</h4><p>' + esc(d.career.move[g] + ' ' + d.career.over[g]) + '</p>';
    return sec(P0 ? '나에게 힘이 되는 기운과 일' : '직업적 특기', lead, body, '직업을 특기 하나로 정하진 마세요. 하고 싶은 일과 지금 형편도 같이 놓고 고르세요.');
  }
  function loveBlock(B, use) {
    if (!B.sure) return null; var ws = pickWeapons(B, use); if (!ws.length) return null;
    var w = ws[0], g = w.group, d = DD(), M = B.M, ch = B.ch, dEl = M.stemEl(ch.pillars.day.s), male = (ch.gender || ch.input && ch.input.gender) !== 'F';
    var sgEl = (dEl + (male ? 2 : 3)) % 5, sTg = M.tenGod(ch.pillars.day.s, M.mainHidden(ch.pillars.day.b));
    var lead = esc(d.love.show[g]);
    var L2 = d.love2;
    // 2026-12-06 가독성: 글 묶음 대신 칸 카드(강점·전략 초록, 주의 빨강)
    var wc = function (t, h, k, ic) { return '<div class="wc-card' + (k ? ' is-' + k : '') + '"><p class="wc-h"><span class="wc-ic" aria-hidden="true">' + ic + '</span>' + esc(t) + '</p>' + h + '</div>'; }, wp = function (t) { return '<p>' + esc(t) + '</p>'; };
    var body = '<div class="wc-grid">' + wc('이런 점에 끌려요', wp(L2.charm[w.el]), 'good', '✦');   // 2판: 특기 오행별로 상대에게 전해지는 매력
    body += wc('마음을 표현할 때', wp(d.love.talk[g]), '', '💬');
    body += wc('잘 맞는 사람, 부딪히는 사람', wp(d.partnerBy[g]), '', '⇄') + '</div>';   // 내 특기 십성별로 맞물리는 상대·부딪히는 지점
    if (use.tenGod) {
      // 특기 오행과 배우자성 오행의 생극(같음·낳음·누름·눌림·받음) + 배우자성 세력 + 배우자 자리(일지)의 원국 합충 — 사실과 관계 방식만, 상대·시기 단정 없음
      var sgName = (male ? '재성' : '관성') + ' ' + EL_K[sgEl], sgPct = B.A.facts[sgEl].pct, rk = ['same', 'gen', 'ctrl', 'ctrlBy', 'genBy'][(sgEl - w.el + 5) % 5];
      var dayRel = (ch.relations || []).filter(function (r) { return r.kind === 'branch' && r.members.indexOf('day') >= 0 && /합|충|형|원진|파|해/.test(r.type); });
      var seenRel = {}, names = dayRel.filter(function (r) { var k = r.type + r.name.replace(/[^一-鿿]/g, '').split('').sort().join(''); if (seenRel[k]) return false; seenRel[k] = 1; return true; }).map(function (r) { return r.name; }).slice(0, 3);   // 같은 관계가 양쪽 자리에서 두 번 나오지 않게
      var hasBond = dayRel.some(function (r) { return /합/.test(r.type); }), hasMove = dayRel.some(function (r) { return /충|형/.test(r.type); });
      var sp = [fill(d.love.spouseLine, { tg: J.이(sTg), sg: sgName, pct: sgPct, amt: sgPct >= 20 ? '넉넉한 편이에요' : sgPct < 10 ? '적은 편이에요' : '보통이에요' }), fill(L2.rel[rk], { sg: sgName })];
      if (sgPct < 10) sp.push(fill(L2.sgWeak, { pct: sgPct }));
      if (names.length && (hasBond || hasMove)) sp.push(fill(L2.day, { br: M.BR[ch.pillars.day.b], names: names.join('·') + (/[합형충진파해]$/.test(names[names.length - 1]) && /[형충]$/.test(names[names.length - 1]) ? '으로' : (bat(names[names.length - 1]) ? '으로' : '로')), mean: L2.dayMean[hasBond && hasMove ? 'both' : hasBond ? 'bond' : 'move'] }));
      body += '<div class="wc-grid wc-one">' + wc('배우자와 나', '<ul class="wc-ul">' + sp.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>', '', '◎') + '</div>';
    }
    body += '<div class="wc-grid">' + wc('이럴 때 조심하세요', wp(d.love.over[g]), 'warn', '!') + wc('더 가까워지려면', wp(L2.strategy[g]), 'good', '↗') + '</div>';
    body += timingBlock(B, 'love', use, w);

    return sec('보조 · 관계에서의 특기 · ' + EL_K[w.el], lead, body, '언제, 어떤 사람을 만나는지는 이 장의 다른 풀이를 봐 주세요.');
  }
  function remedyBlock(B, use) {
    if (!B.sure) return null; var ws = pickWeapons(B, use); if (!ws.length) return null;
    var w = ws[0], g = w.group, d = DD(), A = B.A, dEl = B.M.stemEl(B.ch.pillars.day.s);
    var body = '<h4>' + esc('특기를 키우는 습관') + '</h4><ul class="dp-ul">' + d.remedy.grow[g].map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>';
    var rp = (w.partners || []).filter(function (p) { return p.tone !== 'bad' && p.group !== g; })[0];
    if (rp && use.tenGod) body += '<p>' + esc(fill(d.remedy.partnerGrow, { p: GN[rp.group], r: d.remedy.grow[rp.group][0] })) + '</p>';   // 3판: 짝 능력을 함께 키우는 루틴
    if (ws[1]) body += ws[1].link ? '<h4>' + esc('이어서 해 볼 것') + '</h4><p>' + esc('위 습관이 몸에 붙으면 “' + d.remedy.grow[ws[1].group][0] + '”도 이어서 해 보세요.') + '</p>' : '<h4>' + esc('잘 안 풀릴 때') + '</h4><p>' + esc('하던 대로 해도 안 풀리면 억지로 밀지 말고 “' + d.remedy.grow[ws[1].group][0] + '”로 바꿔 보세요.') + '</p>';
    body += '<h4>' + esc('지나치지 않게') + '</h4><p>' + esc(d.remedy.calm[g] + '을 하나 정해 두세요.' + (/기신|구신/.test(w.role || '') ? ' 이미 많이 쓰고 있는 힘이라 이 규칙이 특히 중요해요.' : '')) + '</p>';
    if (A.yong && use.tenGod) { var yg = (A.yong.el - dEl + 5) % 5; if (yg !== g) body += '<h4>' + esc('부족한 걸 채우려면') + '</h4><p>' + esc(d.remedy.lack[yg] + ' (채우면 좋은 기운: ' + EL_K[A.yong.el] + ')') + '</p>'; }
    body += timingBlock(B, 'remedy', use, w);
    return sec('보조 · 타고난 특기를 쓰는 법', esc('행운의 색이나 물건보다 먼저 할 일이 있어요. 잘하는 일 ') + '<b>' + esc(wTitle(w)) + '</b>' + esc('을 매일 조금씩 쓰는 거예요.'), body, '다 하려고 하지 마세요. 내 생활에 맞는 것 하나만 골라 4주만 해 보세요.');
  }
  // ── 발현 그래프 블록(기존 점수 막대와 다른 모양: 단계 이름 눈금의 선 + 흐름 등급 띠, 점수 숫자 없음) ──
  var EC = ['#4FB477', '#E5664F', '#D2A24C', '#B8C0CF', '#5B8DEF'], FAV_C = { good: '#5FBF9A', ok: 'rgba(255,255,255,.28)', care: '#FF9A3C' };
  var LV_Y = { strong: 4, on: 3, shaky: 3, sup: 2, quiet: 1, trim: 0, hit: 0 };
  function graphRows(B, scope) {
    var tl = B.tl, M = B.M, ch = B.ch; if (!tl) return null;
    if (scope === 'daeun') return { rows: tl.daeun, labs: tl.daeun.map(function (r) { return r.startAge + '세'; }), when: tl.daeun.map(function (r) { return r.startAge + '세부터 10년(' + r.startYear + '~)'; }), nowIdx: curIdx(tl.daeun, B.now) };
    // 2026-11-27 세운 그래프는 지난 10년 + 앞으로 10년(20년). 시기 줄·요약 문장은 지금부터 앞쪽만(그래프 블록 from)
    if (scope === 'seun') { if (!B.tl20) { try { B.tl20 = W().timeline(M, ch, { fromY: B.nowY - 10, years: 20, wolY: B.nowY }); if (B.tl20) B.tl20.seun.forEach(prim); } catch (e) { B.tl20 = null; } } var T20 = B.tl20 || tl, y0 = B.tl20 ? B.nowY - 10 : B.nowY, src = M.seunRange(ch, y0, y0 + T20.seun.length - 1) || []; T20.seun.forEach(function (r, i) { if (r) r.src = src[i]; });
      return { rows: T20.seun, labs: T20.seun.map(function (r) { return "'" + String(r.year).slice(2); }), when: T20.seun.map(function (r) { return r.year + '년'; }), nowIdx: T20.seun.findIndex(function (r) { return r.year === B.nowY; }) }; }
    var all = [B.nowY, B.nowY + 1].reduce(function (a, y) { return a.concat((M.wolun(ch, y) || []).map(function (x) { var r = prim(W().luck(M, ch, x, 'wolun')); if (r) { var k = new Date(x.startMs + 9 * 3600e3); r.src = x; r.startMs = x.startMs; r.month = k.getUTCMonth() + 1; r.y = k.getUTCFullYear(); } return r; })); }, []);
    var ci = Math.max(0, curIdx(all, B.now)), rows = all.slice(ci, ci + 12);
    return { rows: rows, labs: rows.map(function (r) { return r.month + '월'; }), when: rows.map(function (r) { return r.y + '년 ' + r.month + '월'; }), nowIdx: 0 };
  }
  // 2026-12-07 모바일 전수검토: 좁은 화면에서 0.8배로 줄어 눈금 글자가 7px 대로 작아지던 것 — 가로로 넘겨 보는 그래프라 1배 밑으로 줄이지 않고 눈금 글자를 11로
  // 2026-12-16 보기 편하게(만세력 특기 그래프와 같은 방식): 계산·판정은 그대로, 그리기만 바꿈
  //  · 그래프를 줄이지 않는다(글자 실제 11~12px) — 칸이 많으면 가로로 넘기고 왼쪽 눈금은 붙박이 · 눈금 글자는 세 줄만(다섯 줄이 겹쳐 보이던 것)
  //  · 지금 칸 = 세로 띠 + 금색 이름표, 처음 열 때 지금 칸이 가운데(centerNow) · 바람 띠에 글자(좋음·무난·조심) · 구간 줄(전성기·발휘기·돌파기·순항기·정비기, axesOf 그대로)
  //  · 그래프 위 '한눈에' 칩(지금 구간 · 가장 좋은 때) · 전성기 칸에 ★
  var WIND_N = { good: '좋음', ok: '무난', care: '조심' }, WIND_T = { good: '#0d1122', ok: '#eef0f6', care: '#0d1122' }, Q_C = { peak: '#7FD8A8', push: '#FFB36B', show: '#F3E3B5', cruise: 'rgba(255,255,255,.55)', tune: 'rgba(255,255,255,.42)' };
  function svgChart(G, use) {
    var n = G.rows.length, CW = n <= 12 ? 56 : 46, top = 26, step = 16, AXW = 66, yOf = function (y) { return top + (4 - y) * step; }, yX = yOf(0) + 22, yF = yX + 21, yQ = yF + 22, H = (use.favor || G.rows.some(function (r) { return r && r.yf; }) ? yQ : yX) + 8;
    var X = DD().axes || {}, QN = X.name || { peak: '전성기', show: '발휘기', push: '돌파기', cruise: '순항기', tune: '정비기' };
    var wd = n * CW, pts = [], ypts = [], cols = '', nowBand = '', qs = [], dual = G.rows.some(function (r) { return r && r.yf; }), tones = { peak: '#7FD8A8', cruise: '#9CC9F5', push: '#F2A979', tune: 'rgba(255,255,255,.55)' };
    G.rows.forEach(function (r, i) {
      var a = r && r.best; if (!a) return; var x = i * CW + CW / 2, y = yOf(LV_Y[a.level]), isNow = i === G.nowIdx, col = r.b != null ? EC[[4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4][r.b]] : EC[Math.floor((r.s == null ? 0 : r.s) / 2)], hollow = a.level === 'shaky' || a.level === 'trim';
      var q = r.yf ? { k: W().yongName(a, r.yf)[2], n: W().yongName(a, r.yf)[0] } : use.favor && r.favor ? axesOf(a, r.favor.k) : null; qs[i] = q; pts.push(x + ',' + y);
      if (r.yf) { var yy = yOf(Math.max(0, Math.min(4, 2 + r.yf.v))); ypts.push(x + ',' + yy); cols += '<rect x="' + (x - 4) + '" y="' + (yy - 4) + '" width="8" height="8" rx="1.5" fill="#F3C969"/>'; }
      if (isNow) nowBand = '<rect x="' + (x - CW / 2 + 2) + '" y="2" width="' + (CW - 4) + '" height="' + (H - 4) + '" rx="9" fill="#F3E3B5" opacity=".09"/>';
      if (q && q.k === 'peak') cols += '<text x="' + x + '" y="' + (y - 9) + '" text-anchor="middle" font-size="14" fill="#7FD8A8">★</text>';
      cols += '<circle cx="' + x + '" cy="' + y + '" r="' + (isNow ? 6.5 : 5) + '" fill="' + (hollow ? '#0d1122' : col) + '" stroke="' + (isNow ? '#F3E3B5' : col) + '" stroke-width="2"' + (a.level === 'shaky' ? ' stroke-dasharray="2 2"' : '') + '><title>' + esc(G.when[i] + ' ' + r.gz + ' · ' + a.levelK + (r.yf ? ' · 힘이 되는 기운 ' + YN[r.yf.k] : r.favor ? ' · 바람 ' + r.favor.n : '')) + '</title></circle>';
      cols += isNow ? '<rect x="' + (x - CW / 2 + 4) + '" y="' + (yX - 13) + '" width="' + (CW - 8) + '" height="18" rx="9" fill="#F3E3B5"/><text x="' + x + '" y="' + yX + '" text-anchor="middle" font-size="12" font-weight="700" fill="#0d1122">' + esc(G.labs[i]) + '</text>'
        : '<text x="' + x + '" y="' + yX + '" text-anchor="middle" font-size="12" fill="rgba(255,255,255,.62)">' + esc(G.labs[i]) + '</text>';
      if (r.yf) {
        cols += '<rect x="' + (x - CW / 2 + 5) + '" y="' + (yF - 12) + '" width="' + (CW - 10) + '" height="17" rx="8.5" fill="' + FAV_C[YK[r.yf.k]] + '"/><text x="' + x + '" y="' + (yF + 1) + '" text-anchor="middle" font-size="11" font-weight="700" fill="' + WIND_T[YK[r.yf.k]] + '">' + YN[r.yf.k] + '</text><text x="' + x + '" y="' + yQ + '" text-anchor="middle" font-size="12" font-weight="700" fill="' + tones[q.k] + '">' + esc(q.n) + '</text>';
      } else if (use.favor && r.favor) {
        cols += '<rect x="' + (x - CW / 2 + 5) + '" y="' + (yF - 12) + '" width="' + (CW - 10) + '" height="17" rx="8.5" fill="' + FAV_C[r.favor.k] + '"/><text x="' + x + '" y="' + (yF + 1) + '" text-anchor="middle" font-size="11" font-weight="700" fill="' + WIND_T[r.favor.k] + '">' + esc(WIND_N[r.favor.k] || r.favor.n) + '</text>';
        if (q) cols += '<text x="' + x + '" y="' + yQ + '" text-anchor="middle" font-size="12"' + (/peak|push|show/.test(q.k) ? ' font-weight="700"' : '') + ' fill="' + Q_C[q.k] + '">' + esc(QN[q.k]) + '</text>';
      }
    });
    var area = pts.length > 1 && !dual ? '<polygon points="' + pts[0].split(',')[0] + ',' + yOf(0) + ' ' + pts.join(' ') + ' ' + pts[pts.length - 1].split(',')[0] + ',' + yOf(0) + '" fill="rgba(243,227,181,.07)"/>' : '';
    var GL = dual ? [[4, '높음'], [2, '중간'], [0, '낮음']] : [[4, '잘 나옴'], [2, '보통'], [0, '잘 안 먹힘']];
    var grid = [4, 3, 2, 1, 0].map(function (g) { var y = yOf(g); return '<line x1="0" x2="' + wd + '" y1="' + y + '" y2="' + y + '" stroke="rgba(255,255,255,' + (g % 2 ? '.04' : '.10') + ')"/>'; }).join('');
    var axis = '<svg width="' + AXW + '" height="' + H + '" viewBox="0 0 ' + AXW + ' ' + H + '" style="flex:0 0 auto;display:block" aria-hidden="true">' + GL.map(function (g) { return '<text x="' + (AXW - 6) + '" y="' + (yOf(g[0]) + 4) + '" text-anchor="end" font-size="11" fill="rgba(255,255,255,.62)">' + g[1] + '</text>'; }).join('') +
      (use.favor || dual ? '<text x="' + (AXW - 6) + '" y="' + (yF + 1) + '" text-anchor="end" font-size="11" fill="rgba(255,255,255,.62)">' + (dual ? '기운' : '바람') + '</text><text x="' + (AXW - 6) + '" y="' + yQ + '" text-anchor="end" font-size="11" fill="rgba(255,255,255,.62)">구간</text>' : '') + '</svg>';
    // 한눈에: 지금 구간 · 가장 좋은 때(지금부터 앞쪽의 전성기, 없으면 발휘기)
    var chip = function (h, k) { return '<span style="display:inline-flex;flex-wrap:wrap;gap:4px;align-items:center;border:1px solid ' + (k === 'best' ? 'rgba(127,216,168,.55)' : 'rgba(243,227,181,.45)') + ';background:' + (k === 'best' ? 'rgba(127,216,168,.10)' : 'rgba(255,255,255,.04)') + ';border-radius:999px;padding:3px 11px;font-size:.84rem;line-height:1.5">' + h + '</span>'; };
    var gl = [], ni = G.nowIdx, nq = ni >= 0 ? qs[ni] : null;
    if (ni >= 0 && G.rows[ni] && G.rows[ni].best) gl.push(chip('<b style="color:#F3E3B5">지금</b> ' + esc(G.when[ni]) + (nq ? ' · <b style="color:' + (dual ? tones[nq.k] : Q_C[nq.k]) + '">' + esc(dual ? nq.n : QN[nq.k]) + '</b>' : ' · ' + esc(G.rows[ni].best.levelK)), 'now'));
    if (use.favor || dual) {
      var fut = qs.map(function (q, i) { return q && i >= Math.max(0, ni) ? { i: i, k: q.k } : null; }).filter(Boolean), pk = fut.filter(function (o) { return o.k === 'peak'; }), sh = pk.length ? pk : fut.filter(function (o) { return o.k === (dual ? 'push' : 'show'); });
      if (sh.length) gl.push(chip('<b style="color:#7FD8A8">' + (pk.length ? (dual ? '★ 기회인 때' : '★ 가장 좋은 때') : dual ? '애써서 뚫는 때' : '실력이 나오는 때') + '</b> ' + esc(sh.slice(0, 3).map(function (o) { return G.when[o.i]; }).join(' · ') + (sh.length > 3 ? ' 외 ' + (sh.length - 3) + '번' : '')), 'best'));
    }
    return (gl.length ? '<div style="display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 4px">' + gl.join('') + '</div>' : '') +
      '<div class="wc-chw" style="display:flex;align-items:flex-start;margin:4px 0 8px">' + axis + '<div class="wc-ch" style="flex:1 1 auto;min-width:0;overflow-x:auto"' + (ni >= 0 ? ' data-nx="' + (ni * CW + CW / 2) + '"' : '') + '><svg width="' + wd + '" height="' + H + '" viewBox="0 0 ' + wd + ' ' + H + '" style="display:block" role="img" aria-label="' + (dual ? '힘이 되는 기운과 타고난 특기 그래프' : '특기 활성도 단계 그래프') + '">' + nowBand + grid + area +
      (dual ? '<polyline points="' + ypts.join(' ') + '" fill="none" stroke="#F3C969" stroke-width="4" stroke-linejoin="round"/>' : '') +
      '<polyline points="' + pts.join(' ') + '" fill="none" stroke="rgba(243,227,181,.75)" stroke-width="' + (dual ? '1.5" stroke-dasharray="5 4' : '2') + '"/>' + cols + '</svg></div></div>';
  }
  // 처음 그릴 때 가로로 넘기는 그래프를 지금 칸이 가운데 오게(브라우저에서만, 숨은 장이면 보일 때 다시)
  if (typeof document !== 'undefined' && root.MutationObserver && root.requestAnimationFrame) (function () {
    var qd = false, run = function () { qd = false; try { document.querySelectorAll('.wc-ch[data-nx]:not([data-sc])').forEach(function (el) { if (!el.clientWidth) return; el.setAttribute('data-sc', '1'); if (el.scrollWidth > el.clientWidth + 4) el.scrollLeft = Math.max(0, +el.getAttribute('data-nx') - el.clientWidth / 2); }); } catch (e) { } };
    var go = function () { if (qd) return; qd = true; root.requestAnimationFrame(run); };
    var start = function () { if (!document.body) return; new root.MutationObserver(go).observe(document.body, { childList: true, subtree: true }); document.addEventListener('click', go, true); };
    if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  })();
  function graphBlock(B, topic, scope, use) {
    if (!B.sure || !B.tl) return null; var ws = pickWeapons(B, use); if (!ws.length || !use.activation) return null;
    var G = graphRows(B, scope); if (!G || G.rows.filter(function (r) { return r && r.best; }).length < 3) return null;
    // 띠(유리도): 재물·인연·커리어는 그 주제의 기존 지수 등급(이 장 위 시기 그래프와 같은 엔진 지수), 없으면 전체 흐름 등급. 활성도와 합치지 않는다
    var LGm = root.MantraLuckGrade, lvl = scope === 'wolun' ? 'wolun' : 'seun', dk = { wealth: 'wealth', love: 'love', career: 'career' }[topic], favName = '그 시기 전체 흐름 등급';
    /* 2026-12-07 커리어 전수 검토 ②: 일은 이 장 위 그래프·순위가 쓰는 '일 흐름 지수'(Deep.scoreOf → tierOf)로 띠를 칠한다 — 직업 지수(evaluateDomainLuck)와 등급이 엇갈리던 문제 */
    var DPk = R.Deep, TTk = R.ReadingText;
    if (dk === 'career' && scope !== 'daeun' && DPk && DPk.pct10 && DPk.scoreOf && TTk && TTk.tierOf) {
      var usedC = 0; G.rows = G.rows.map(function (r) { if (!r || !r.src) return r; var v = null; try { v = DPk.pct10(DPk.scoreOf(r.src)); } catch (e) { v = null; } if (!Number.isFinite(v)) return r; usedC++; var t = TTk.tierOf(v), c = {}; for (var k in r) c[k] = r[k]; c.favor = { k: t.k, n: t.n, v: v }; return c; });
      if (usedC) { favName = '일 흐름 지수 등급(이 장 위 그래프와 같은 점수)'; dk = 'done'; }
    }
    if (dk && dk !== 'done' && scope !== 'daeun' && LGm && LGm.metric && B.M.evaluateDomainLuck) {
      var used = 0; G.rows = G.rows.map(function (r) { if (!r || !r.src) return r; var dd = null; try { dd = B.M.evaluateDomainLuck(B.ch, r.src, lvl); } catch (e) { dd = null; } var o = dd && dd[dk]; if (!o || !Number.isFinite(o.score)) return r; used++; var gg = LGm.metric(dk, o.score), c = {}; for (var k in r) c[k] = r[k]; c.favor = { k: gg.k, n: gg.n }; return c; });
      if (used) favName = { wealth: '재물 지수 등급', love: '인연 지수 등급', career: '직업 지수 등급' }[dk] + '(이 장 위 시기 그래프와 같은 점수)';
    }
    // 2026-11-28 종합: 띠 = 인생 흐름 점수 등급(이 장 위 그래프·만세력 특기 그래프와 같은 계산, 65↑ 좋음·45↑ 무난)
    var LF = R.PeakReading && R.PeakReading.lifeOf;
    if (!dk && LF) { var usedL = 0; G.rows = G.rows.map(function (r) { if (!r) return r; var x = r.src || (scope === 'daeun' ? (B.ch.daeun.list || []).filter(function (q) { return q.startYear === r.startYear; })[0] : null), n = null; try { n = x ? LF(B.M, B.ch, x, scope === 'daeun' ? 'daeun' : 'luck') : null; } catch (e) { n = null; } if (!Number.isFinite(n)) return r; usedL++; var k = n >= 65 ? 'good' : n >= 45 ? 'ok' : 'care', c2 = {}; for (var kk in r) c2[kk] = r[kk]; c2.favor = { k: k, n: { good: '좋음', ok: '무난', care: '조심' }[k], v: n }; return c2; });
      if (usedL) favName = '인생 흐름 점수 등급(이 장 위 그래프와 같은 점수)'; }
    G.rows = G.rows.map(function (r) { if (!r) return r; var yf = W().yongFlow ? W().yongFlow(B.ch, r) : null; if (!yf) return r; var c3 = {}; for (var k3 in r) c3[k3] = r[k3]; c3.yf = yf; return c3; });
    if (G.rows.some(function (r) { return r && r.yf; })) {
      var w2 = pickWeapons(B, use)[0], from2 = scope === 'daeun' || scope === 'seun' ? Math.max(0, G.nowIdx) : 0, names = { peak: [], cruise: [], push: [] };
      G.rows.forEach(function (r, i) { if (i >= from2 && r && r.yf && r.best) { var k = W().yongName(r.best, r.yf)[2]; if (names[k]) names[k].push(G.when[i]); } });
      var lim2 = function (a) { return a.slice(0, 4).join(', ') + (a.length > 4 ? ' 외 ' + (a.length - 4) + '번' : ''); }, ls = [];
      ls.push(names.peak.length ? '기회인 때는 ' + lim2(names.peak) + '이에요. 미뤄 둔 큰 결정은 이때 해 보세요.' : '흐름과 특기가 함께 서는 때는 없어요. 흐름이 좋은 때를 먼저 잡으세요.');
      if (names.cruise.length) ls.push('흐름이 받쳐 주는 때는 ' + lim2(names.cruise) + '이에요. 배우고 준비하기 좋아요.');
      if (names.push.length) ls.push('애써야 하는 때는 ' + lim2(names.push) + '이에요. 한꺼번에 벌이지 마세요.');
      var TK = { self: '일과 생활', wealth: '돈', career: '일', love: '인연' }[topic] || '';
      return sec('힘이 되는 기운의 흐름 · ' + TK + (scope === 'daeun' ? ' 평생' : scope === 'wolun' ? ' 앞으로 12달' : ' 해마다'), esc('굵은 선은 나에게 힘이 되는 기운이 들어오는 정도예요. 점선은 타고난 특기로, 보조로 함께 봐요.'), svgChart(G, use) + '<ul class="dp-mi dp-key wc-key"><li><b>굵은 선</b> 힘이 되는 기운</li><li><b>점선</b> 타고난 특기(' + esc(EL_K[w2.el] + ' · ' + WD().el[w2.el].title) + ')</li><li><b>구간</b> 기회(둘 다) · 받쳐 줌(기운만) · 애써야(특기만) · 다지기 · 금색 칸 = 지금</li></ul><ul class="dp-ul">' + ls.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>', '');
    }
    var d = DD(), g = d.graph, w = ws[0], strong = WD().el[w.el].strengths.slice(0, 2).join('·');
    var from = scope === 'daeun' || scope === 'seun' ? Math.max(0, G.nowIdx) : 0;   // 요약은 지금부터 앞쪽만(그래프는 평생 전체·세운은 지난 10년까지)
    var pick = function (f) { return G.rows.map(function (r, i) { return i >= from && f(r) ? G.when[i] : null; }).filter(Boolean); };
    var isOn = function (r) { return r && r.best && /strong|on|shaky/.test(r.best.level); };
    var onL = pick(isOn), cruise = use.favor ? pick(function (r) { return r && r.best && !isOn(r) && r.favor && r.favor.k === 'good'; }) : [], both = use.favor ? pick(function (r) { return isOn(r) && r.favor && r.favor.k === 'good'; }) : [], over = use.favor ? pick(function (r) { return isOn(r) && r.favor && r.favor.k === 'care'; }) : [], low = pick(function (r) { return r && r.best && /hit|trim/.test(r.best.level); });
    var lim = function (a) { return a.slice(0, 4).join(', ') + (a.length > 4 ? ' 외 ' + (a.length - 4) + '번' : ''); };
    var T = g[topic] || g.self, lines = [];
    var allOver = onL.length && over.length === onL.length && !both.length;   // 켜지는 구간이 모두 조심이면 같은 목록을 두 번 말하지 않는다
    lines.push(allOver ? fill(T.allOver, { list: lim(onL) }) : onL.length ? fill(T.on, { list: lim(onL), s: strong }) : fill(T.none, { s: strong }));
    if (both.length) lines.push(fill(T.both, { list: lim(both) }));
    if (over.length && !allOver) lines.push(fill(T.over, { list: lim(over) }));
    if (cruise.length && T.cruise) lines.push(fill(T.cruise, { list: lim(cruise) }));
    if (low.length) lines.push(fill(T.low, { list: lim(low) }));
    var leg = '선 = 기량, 특기 발현도(' + EL_K[w.el] + ' · ' + WD().el[w.el].title + ')' + (use.favor ? ' · 아래 띠 = 바람, ' + favName + '(초록 좋음·회색 무난·주황 조심)' : '') + ' · 점 색 = 그 시기에 들어오는 기운의 색 · 선과 띠는 따로 매긴 값이라 더하지 않아요';
    return sec(fill(g.cap[scope], { t: TOPIC_K[topic] }), esc(fill(T.lead[scope] || T.lead.seun, { s: strong })), svgChart(G, use) + '<ul class="dp-mi dp-key wc-key" title="' + esc(leg) + '"><li><b>선</b> 높을수록 내 특기(' + esc(EL_K[w.el] + ' · ' + WD().el[w.el].title) + ')가 잘 나오는 때</li>' + (use.favor ? '<li><b>바람</b> 그때의 운 — 초록 좋음 · 회색 무난 · 주황 조심</li><li><b>구간</b> 운과 실력을 함께 보고 붙인 이름 · ★ 전성기 · 금색 칸 = 지금</li>' : '<li><b>금색 칸</b> 지금</li>') + '<li><b>점 색</b> 그 시기에 들어오는 기운</li></ul><ul class="dp-ul">' + lines.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>', '');
  }
  // ── 바람·기량·결과 블록(view:'axes') — 이 장 위의 흐름 순위(바람)를 그대로 받아, 같은 시기의 기량·결과를 겹친다 ──
  function monthLuck(B, y, m) { var list = (B.M.wolun(B.ch, y - 1) || []).concat(B.M.wolun(B.ch, y) || []), x = list.filter(function (o) { var k = new Date(o.startMs + 9 * 3600e3); return k.getUTCFullYear() === y && k.getUTCMonth() + 1 === m; })[0]; return x ? prim(W().luck(B.M, B.ch, x, 'wolun')) : null; }
  function axesRows(B, H, topic, scope) {
    var T = R.ReadingText, LGm = root.MantraLuckGrade, out = [];
    if (scope === 'peak') {
      var PR = R.PeakReading, sd = H.sd || {}; if (!PR || !T || !T.timingScore || !B.tl) return null; var pk = null; try { pk = PR.build(sd, B.who, { M: B.M, ch: B.ch, now: B.now }); } catch (e) { pk = null; }
      var ys = pk && pk.readingVisualData && pk.readingVisualData.peakPicks || []; if (!ys.length) return null;
      var one = function (p) { var r = B.tl.daeun.filter(function (q) { return q && q.startYear === p.startYear; })[0]; if (!r || !r.best) return null; var n = T.timingScore(p, 'life'), t = T.tierOf(n);
        return ({ label: p.startYear + '~' + p.endYear + '년(' + Math.floor(p.startAge) + '~' + (Math.floor(p.startAge) + 10) + '세)', gz: (p.ganzhi || r.gz) + ' 대운', wind: t.k, windN: '인생 흐름 ' + n + '점 ' + t.n, a: r.best, yf: W().yongFlow ? W().yongFlow(B.ch, r) : null, short: p.startYear + '~' + p.endYear + '년', t: p.startYear }); };
      ys.forEach(function (y) { var p = (sd.daewoon || []).filter(function (q) { return q.startYear === y; })[0], o = p && one(p); if (o) out.push(o); });
      out.rest = (sd.daewoon || []).filter(function (p) { return ys.indexOf(p.startYear) < 0 && p.endYear >= (sd.nowYear || B.nowY) && p.startAge < 80; }).map(one).filter(Boolean);
      return out;
    }
    var kind = topic === 'self' ? 'career' : topic, RF = R.ReadingFeature; if (!RF || !RF.rank) return null;
    var top = RF.rank(B.M, B.ch, B.now, kind, scope === 'month' ? 'month' : 'year'); if (!top || top.length < 3) return null;
    var KN = { wealth: '재물 지수', love: '인연 지수', career: '일 흐름 지수' }[kind];
    var mk = function (x) {
      var r = scope === 'month' ? monthLuck(B, x.y, x.m) : (B.tl.seun.filter(function (q) { return q && q.year === x.y; })[0] || null); if (!r || !r.best) return null;
      var g = kind === 'career' ? (T && T.tierOf ? T.tierOf(x.v) : null) : (LGm && LGm.metric ? LGm.metric(kind, x.v) : null); if (!g) return null;
      return { label: scope === 'month' ? x.y + '년 ' + x.m + '월' : x.y + '년', gz: x.gz, wind: g.k, windN: KN + ' ' + x.v + '점 ' + g.n, a: r.best, yf: W().yongFlow ? W().yongFlow(B.ch, r) : null, short: scope === 'month' ? x.y + '년 ' + x.m + '월' : x.y + '년', t: x.y * 100 + (x.m || 0) };
    };
    top.slice(0, 3).forEach(function (x) { var o = mk(x); if (o) out.push(o); }); out.rest = top.slice(3).map(mk).filter(Boolean);
    return out;
  }
  var YK = { hi: 'good', mid: 'ok', lo: 'care' };
  var DUAL = { cap: { peak: '힘이 되는 기운으로 다시 본 전성기', year: '힘이 되는 기운으로 다시 본 TOP 3 해', month: '힘이 되는 기운으로 다시 본 TOP 3 달' }, lead: '먼저 그때 나에게 힘이 되는 기운이 들어오는지를 보고, 타고난 특기는 보조로 함께 봤어요.' };
  function axesBlock(B, H, topic, scope, use) {
    if (!B.sure || !B.tl || !use.activation) return null; var w = pickWeapons(B, use)[0]; if (!w) return null;
    var X = DD().axes, rows = axesRows(B, H, topic, scope); if (!X || !rows || !rows.length) return null;
    var dual = rows.every(function (o) { return o.yf; });
    var tt = X.tip[topic] || X.tip.self, strong = WD().el[w.el].strengths.slice(0, 2).join('·'), seen = {};
    var li = rows.map(function (o, i) {
      var q = axesOf(o.a, dual ? YK[o.yf.k] : o.wind); if (!q) return '';
      var tip = seen[q.k] ? '' : tt[q.k]; seen[q.k] = 1;   // 같은 갈래가 다시 오면 이름만(같은 문장 반복 안 함)
      var nr = q.resN + (bat(q.resN) ? '이라' : '라'), res = q.res && !seen['r' + q.res] ? fill(q.res === 'heavy' ? X.resHeavy : X.resLight, { nr: nr }) : ''; if (q.res) seen['r' + q.res] = 1;   // 결과 문장도 같은 종류는 처음 한 번만
      var bits = ['바람 ' + X.wind[q.wind] + '(' + o.windN + ')', '기량 ' + X.blade[q.blade] + '(' + o.a.levelK + ')'].concat(o.a.useFav ? ['결과 ' + o.a.useFav.n] : []);
      if (dual) { var nmy = W().yongName(o.a, o.yf)[0]; bits = ['힘이 되는 기운 ' + YN[o.yf.k], '흐름 ' + String(o.windN).replace(/^.* (\d+점 \S+)$/, '$1'), '타고난 특기 ' + o.a.levelK].concat(o.a.useFav ? ['결과 ' + o.a.useFav.n] : []); return '<li><b>' + esc(o.label + ' ' + o.gz) + ' → ' + esc(nmy) + '</b> <span class="dp-mi">' + esc(bits.join(' · ')) + '</span><br>' + esc((W().yongName(o.a, o.yf)[1] + '.' + (tip ? ' ' + tip : '') + (res ? ' ' + res : '')).trim()) + '</li>'; }
      return '<li><b>' + esc(o.label + ' ' + o.gz) + ' → ' + esc(X.name[q.k]) + '</b> <span class="dp-mi">' + esc(bits.join(' · ')) + '</span><br>' + esc((X.mean[q.k] + '. ' + tip + (res ? ' ' + res : '')).trim()) + '</li>';
    }).filter(Boolean);
    if (!li.length) return null;
    var rest = (dual ? [] : rows.rest || []).map(function (o) { var q = axesOf(o.a, o.wind); return q && (q.k === 'push' || q.k === 'show') ? { o: o, q: q } : null; }).filter(Boolean).sort(function (x, y) { return (x.q.k === 'push' ? 0 : 1) - (y.q.k === 'push' ? 0 : 1); }).slice(0, 3).sort(function (x, y) { return x.o.t - y.o.t; });
    var restL = rest.length ? '<li><b>' + esc(X.outside[scope]) + '</b> <span class="dp-mi">' + esc(rest.map(function (z) { return z.o.short + '(' + X.name[z.q.k] + ' · ' + z.o.windN.replace(/^.* (d+점 S+)$/, '$1') + ')'; }).join(', ')) + '</span><br>' + esc(rest.some(function (z) { return z.q.k === 'push'; }) ? X.outsidePush : X.outsideShow) + '</li>' : '';
    if (restL) li.push(restL);
    // 설명 문단은 전성기 장에서만 길게, TOP 3 장은 한 줄(여러 장에 같은 설명이 반복되지 않게)
    var lead = scope === 'peak' ? fill(X.lead, { s: strong }) + (rows.some(function (o) { return o.a.useFav; }) ? X.leadRes : '') : fill(X.leadShort[scope], { s: strong, t: X.leadT[topic] || X.leadT.self });
    if (dual) return sec(DUAL.cap[scope], esc(DUAL.lead), '<ul class="dp-ul">' + li.join('') + '</ul>' + (scope === 'peak' ? '<p class="dp-mi">' + esc(X.foot) + '</p>' : ''), '');
    return sec(X.cap[scope], esc(X.keep[scope]) + '<br>' + esc(lead), '<ul class="dp-ul">' + li.join('') + '</ul>' + (scope === 'peak' ? '<p class="dp-mi">' + esc(X.foot) + '</p>' : ''), '');
  }
  var BUILD = { self: selfBlock, wealth: wealthBlock, career: careerBlock, love: loveBlock, remedy: remedyBlock };

  // 2026-11-27 고객용 쉬운 말: 공용 판정 모듈(만세력은 명리 용어 그대로)이 준 문장을 이 블록에서만 풀어 쓴다
  function plainWp(h) {
    return h == null ? h : String(h).replace(/십신의 구조·실제 작용/g, '역할(십신)의 짜임과 실제 쓰임').replace(/([子丑寅卯辰巳午未申酉戌亥]{2})충(?=\s|$|[ ,.·—)<])/g, '$1충(두 글자가 서로 흔듦)');
  }
  function has(custom) { return /^wp:/.test(String(custom || '')); }
  function render(part, H, id) {
    if (!API.on) return null;
    var cid = String(part.custom).slice(3), row = cfg.rows[cid] || cfg.rows[id]; if (!row || !row.on || BLOCKED.test(cid)) return null;
    var B = base(H); if (!B) return null;
    var html = null; try { html = row.view === 'graph' ? graphBlock(B, row.topic, row.scope, row.use) : row.view === 'axes' ? axesBlock(B, H, row.topic, row.scope, row.use) : BUILD[row.topic](B, row.use); } catch (e) { html = null; }
    if (html && BANNED.test(html.replace(/<[^>]+>/g, ' '))) return null;
    return plainWp(html);
  }
  // 관리자 미리보기·검사용: 장 ID 없이 주제·설정으로 바로 그린다
  // 관리자 미리보기: 설정 줄 하나(형태·범위 포함)로 그린다
  function previewRow(H, row) { var B = base(H); if (!B || !row) return null; var c = sanitize({ rows: { timeline_x_preview: row } }), r = c && c.rows.timeline_x_preview; if (!r) return null; return r.view === 'graph' ? graphBlock(B, r.topic, r.scope, r.use) : r.view === 'axes' ? axesBlock(B, H, r.topic, r.scope, r.use) : BUILD[r.topic](B, r.use); }
  function preview(H, topic, use) { var B = base(H); if (!B || !BUILD[topic]) return null; return BUILD[topic](B, u(use || DEFAULT_ROWS[Object.keys(DEFAULT_ROWS).filter(function (k) { return DEFAULT_ROWS[k].topic === topic && DEFAULT_ROWS[k].view !== 'graph'; })[0]].use)); }

  // ── 공개 스위치·설정 불러오기(aptitude-chapters.js 와 같은 방식) ──
  function localFlag() {
    try {
      var f = root.MANTRA_FLAGS; if (f && f.weaponChapters === true) return true;
      var h = root.location && root.location.hostname || '';
      if (/^(localhost|127\.0\.0\.1)$/.test(h) || /^[a-z0-9][a-z0-9-]*\.mantramanse\.pages\.dev$/i.test(h)) return /[?&]mantraFlags=[A-Za-z,]*\bweaponChapters\b/.test(root.location.search || '');
    } catch (e) { }
    return false;
  }
  var readyP = null;
  function getJson(url) { return root.fetch(url, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }
  function loadDeps() {
    // 직업 판정(/job-weapon.js)은 직업 DB(/wealth-career-data.js·/wealth-career-jobs.js)가 필요 — 없는 것만 불러온다
    var DOC = root.document; if (!DOC) return Promise.resolve();
    var need = [[!WD(), '/weapon-data.js?v=20261210-pct'], [!W(), '/weapon.js?v=20261231-power'], [!root.MantraWealthCareerData, '/wealth-career-data.js?v=20261220-card'], [!(root.MantraWealthCareerData && root.MantraWealthCareerData.JOBS && root.MantraWealthCareerData.JOBS.length), '/wealth-career-jobs.js?v=20261220-card'], [!(root.MantraWealthCareerData && root.MantraWealthCareerData.ROLES), '/wealth-career-roles.js?v=20261206'], [!root.MantraJobWeapon, '/job-weapon.js?v=20261231-power']].filter(function (x) { return x[0]; }).map(function (x) { return x[1]; });
    if (!need.length) return Promise.resolve();
    return need.reduce(function (p, src) { return p.then(function () { return new Promise(function (ok) { var s = DOC.createElement('script'); s.src = src; s.async = false; s.onload = ok; s.onerror = ok; DOC.head.appendChild(s); }); }); }, Promise.resolve());
  }
  function ready() {
    if (readyP) return readyP;
    if (!root.fetch) return (readyP = Promise.resolve(localFlag()));
    var flagP = localFlag() ? Promise.resolve(true) : (root.MantraLastGood ? Promise.resolve(root.MantraLastGood.json('/api/luck-flags', 5000, function (d) { return !!(d && typeof d === 'object' && Number.isInteger(d.version)); })) : getJson('/api/luck-flags')).then(function (d) { return d === true || !!(d && d.weaponChapters === true); }).catch(function () { return false; });
    return (readyP = flagP.then(function (on) {
      if (!on) return false;
      return Promise.all([loadDeps(), getJson('/api/weapon-links').then(function (d) { if (d && d.rows) setConfig(d); })]).then(function () { API.on = true; inject(); return true; });
    }));
  }
  function readyWithin(ms) { return Promise.race([ready(), new Promise(function (ok) { setTimeout(function () { ok(API.on); }, ms || 2500); })]); }
  if (root.document && root.fetch) { try { ready(); } catch (e) { } }
  if (R.ReadingFeature) inject();

  var API = { VERSION: VERSION, on: false, TOPICS: TOPICS, TOPIC_K: TOPIC_K, USE_KEYS: USE_KEYS, USE_K: USE_K, DEFAULT_ROWS: DEFAULT_ROWS, BLOCKED: BLOCKED, BANNED: BANNED,
    has: has, render: render, axesOf: axesOf, daeunBlades: daeunBlades, bladeOf: bladeOf, AX_SCOPES: AX_SCOPES, AX_K: AX_K, preview: preview, previewRow: previewRow, SCOPES: SCOPES, setConfig: setConfig, rows: rowsOf, inject: inject, sanitize: sanitize, ready: ready, readyWithin: readyWithin, localFlag: localFlag };
  R.WeaponChapters = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
