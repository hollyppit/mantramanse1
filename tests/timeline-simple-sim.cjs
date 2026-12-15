// 운명의 타임라인 간단 보기(스위치 tlSimple, 2026-11-26) 정적 검사
//  · 스위치: 기본 꺼짐 · 모두 켜기에 딸려 켜지지 않음 · 관리자 버튼
//  · 화면: 꺼지면 예전 순서 그대로, 켜면 무료 콘텐츠 맨 위 · 시기 카드 접기 · 계산 함수 호출은 그대로
//  · 테마: timeline-occult.css 의 규칙은 모두 #tq.tq-simple 범위 · /report/ 와 /report/hub/ 에서 불러옴
const fs = require('fs'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..'), rd = f => fs.readFileSync(path.join(root, f), 'utf8');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
(async () => {
  const { applyFlags } = await import('file://' + path.join(root, 'functions/api/luck-flags.js').replace(/\\/g, '/'));
  const on = applyFlags(null, { flags: { tlSimple: true } }, 't', 'b');
  ok(on.doc && on.doc.tlSimple === true, 'tlSimple 을 켤 수 있어야 함');
  ok(applyFlags(null, { on: true }, 't', 'b').doc.tlSimple === false, '모두 켜기에 간단 보기가 딸려 켜지면 안 됨');
  ok(/tlSimple: false/.test(rd('feature-flags.js')), 'feature-flags 기본 꺼짐');
  const admin = rd('report/admin/v2-luckenv.js');
  ok(/id="leTS"/.test(admin) && /\$\('#leTS'\)\.onclick/.test(admin) && /flags: \{ tlSimple: v \}/.test(admin), '관리자 버튼');

  const js = rd('report/hub/hub-timeline.js');
  ok(/simple: on\('tlSimple'\)/.test(js) && /var SIMPLE = !!\(GF && GF\.simple\)/.test(js), '스위치 → SIMPLE');
  ok(/var SEC_ORDER = \['glance', 'now', 'themes', 'birth', 'free', 'flow', 'mine'\]/.test(js), '꺼짐: 주제별 상세풀이 3번째(2026-12-08)');
  ok(/if \(SIMPLE\) \{ SEC_ORDER = \['free', 'glance', 'themes', 'birth', 'now', 'mine'\]; secs = secs.filter\(function \(x\) \{ return x.id !== 'flow'; \}\)/.test(js), '켜짐: 무료 콘텐츠 맨 위·주제별 상세풀이 3번째·명부 4번째(2026-12-10)·큰 물줄기는 지금 나의 운에 합침(2026-12-16)');
  ok(/class="tq' \+ \(SIMPLE \? ' tq-simple' : ''\)/.test(js), '루트 class');
  // 2026-12-04: 간단 보기 카드는 한 줄 결론·한눈에 보기·분야 점수·상세 풀이 링크만 (자세히 보기·근거 상자는 사용자 결정으로 뺌)
  const simpleBlock = js.slice(js.indexOf('if (SIMPLE) {   // 간단 보기'), js.indexOf("return '<article class=\"tq-card u-'"));
  ['qk', 'domHtml(it, lvl)', 'fieldBars(it)', 'acts'].forEach(k => ok(simpleBlock.includes(k), '간단 카드에 ' + k));
  ok(!/tq-more|자세히 보기 <span>풀이 전문/.test(simpleBlock), '대운·세운·월운 카드에 자세히 보기 접기 없음(2026-12-04 사용자 결정: 타임라인 홈에서 뺌)');
  const actsLine = js.split(String.fromCharCode(10)).find(l => l.includes('var acts = ')) || ''; const actsCode = actsLine.split('/*')[0]; ok(actsLine && !/자세한 근거 보기|tq-evbox|data-ev=|go\?to=future|tq-lnk/.test(actsCode), '간단 보기 카드에 자세한 근거 보기·이 시기 상세 풀이 링크 없음(2026-12-04 사용자 결정)');
  ok(/history\.replaceState\(history\.state, '', location\.pathname \+ location\.search \+ '#\/timeline'\)/.test(rd('report/hub/hub.js')), '#/go 관문: 떠나기 전 주소를 타임라인으로(뒤로 오면 테마 유지)');
  ok(js.includes("fold('원국 한눈에 보기', '강약 · 필요한 기운 · 격', SIMPLE ? '' : ovBox)") && js.includes("fold('내 사주의 기운 흐름', '기운끼리 돕고 누르는 모습', SIMPLE ? '' : nfBox)"), '간단 보기에서 원국 한눈에 보기·기운 흐름 없음(2026-12-04)');
  ok(/if \(SIMPLE\) return '';\s+\/\* 2026-12-04 사용자 결정: 무료 화면에서 '장기 운세 요약'/.test(js) && js.includes("(SIMPLE ? '</div>' : '' +"), '간단 보기에서 장기 운세 요약·자미두수 10년·해마다 흐름 없음(2026-12-04)');
  ok(js.includes("(SIMPLE ? '' : fold('자미두수', '별자리로 본 나',"), '간단 보기에서 자미두수 접기 없음(2026-12-04 사용자 결정)');
  ok(!/function carHtml\(\) \{\s+if \(SIMPLE\) return/.test(js), '자동차로 쉽게 보기는 남김(2026-12-04 사용자 결정)');
  ok(js.includes('TG.nowChain(M, ch, now, { nog: NOG })'), '자동차 비유에 등급 글자 빼기 옵션(nog) 전달');
  { require('vm').runInThisContext(rd('engine.js'), { filename: 'engine.js' }); globalThis.window = globalThis; ['luck-grade.js', 'report/hub/timeline-graph.js'].forEach(f => { try { require('vm').runInThisContext(rd(f), { filename: f }); } catch (e) { } }); const M2 = globalThis.Manse;
    const TGx = globalThis.MantraTLGraph, ch1 = M2.compute({ year: 1990, month: 3, day: 15, hour: 14, minute: 0, gender: 'F' }), now1 = Date.UTC(2026, 11, 4);
    const c1 = TGx.nowChain(M2, ch1, now1, { nog: true }), all1 = c1.line + ' ' + c1.items.map(x => x.now).join(' ');
    ok(!/좋음|무난|조심|부담|보수적으로/.test(all1), '무료 자동차 비유에 등급 글자 없음: ' + all1.slice(0, 120));
    const c2 = TGx.nowChain(M2, ch1, now1); ok(/좋음|무난|조심/.test(c2.line + c2.items.map(x => x.now).join(' ')), '옵션 없으면 예전 그대로(등급 표시)'); }
  ok(js.includes("LIFE_AFTER = SIMPLE ? '' : lf"), '간단 보기에서 인생 전체 한 줄로 보기 없음(2026-12-04 사용자 결정)');

  // 2026-12-05 사용자 요청: 자동차로 쉽게 보기는 '오늘 무료로 보기' 안에 펼쳐 두고(흐름 영역에서는 뺌), 간단 보기는 쉬운 뜻 먼저·용어는 작게
  { const free = js.slice(js.indexOf('function freeHtml()'), js.indexOf('function mineHtml()')), flow = js.slice(js.indexOf('function flowHtml()'), js.indexOf('function nowHtml()'));
    ok(free.includes('(SIMPLE ? carPlainHtml() : (carFirst() ? carHtml()'), '자동차 카드가 오늘 무료로 보기 안에');
    ok(!/carHtml\(\)|carPlainHtml\(\)/.test(flow), '인생의 큰 물줄기에는 자동차 카드 없음');
    ok(/<details class="tq-car tq-car-free"' \+ \(carFirst\(\) \? ' open' : ''\)/.test(js) && js.includes(`'<details class="tq-car" open>'`) && /mt_car_seen_tl/.test(js), '자동차 카드: 처음 방문만 펼침(2026-12-16)');
    const car = js.slice(js.indexOf('function carPlainHtml()'), js.indexOf('// 인생 전체(태어난 해부터 90년)'));
    ['타고난 나', '10년 운', '올해 운', '이번 달 운', '오늘 운'].forEach(w => ok(car.includes(`'${w}'`), '자동차 카드 쉬운 이름 ' + w));
    ok(!/gradeOf|sigFlow|좋음|조심/.test(car), '자동차 카드에 등급 없음');
    ok(/var TG_L = \{ 비견:/.test(js) && /var TGW = function \(it\) \{ var t = TGN\(it\); return SIMPLE && TG_W\[t\]/.test(js), '간단 보기에서만 십신 → 쉬운 말'); }
  const css = rd('report/hub/timeline-occult.css');
  const rules = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@keyframes[^{]+\{(?:[^{}]*\{[^}]*\})*\s*\}/g, '').replace(/@media[^{]+\{/g, '').split('}').map(x => x.split('{')[0].trim()).filter(Boolean);
  const top = sel => { const out = []; let d = 0, cur = ''; for (const ch of sel) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && !d) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out; };   // :is(a, b) 안의 쉼표는 나누지 않음
  const bad = rules.filter(sel => top(sel).some(s => !/#tq\.tq-simple/.test(s)));
  ok(!bad.length, 'CSS 전부 #tq.tq-simple 범위: ' + bad.slice(0, 3).join(' | '));
  const story = rd('report/story/story.js'), hubIdx = rd('report/hub/index.html');
  ok(/'theme-mist\.css', 'timeline-occult\.css'\]/.test(story), '/report/ 에서 불러옴');
  ok(/timeline-occult\.css\?v=/.test(hubIdx), '/report/hub/ 에서 불러옴');
  console.log('timeline-simple-sim PASS ' + n + '항목 · 스위치 tlSimple 기본 꺼짐 · 무료 맨 위 · 접기만(계산 그대로) · CSS 범위');
})().catch(e => { console.error(e); process.exit(1); });
