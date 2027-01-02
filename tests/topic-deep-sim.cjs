// 무빙툰 주제 심화 블록(report/v2/topic-deep.js) 검증:  node tests/topic-deep-sim.cjs [사주 수=40]
// 스위치 꺼짐이면 아무것도 붙지 않음 · 켜지면 계획한 모든 블록이 그려짐 · 깨진 값 없음 · 등급 구간이 만세력과 같음 ·
// 궁합(상대 없음/1명/여러 명) · 저장된 집 정보로 현공 · 명당 순위 · reading-feature.js 연결 · 같은 입력이면 같은 결과
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const store = {}; globalThis.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
globalThis.window = globalThis;
const load = f => vm.runInThisContext(fs.readFileSync(path.join(root, f), 'utf8'), { filename: f });
load('engine.js'); load('luck-grade.js'); load('luck-element-theme.js');
['compat-pair.js', 'fengshui-data.js', 'fengshui-engine.js', 'wealth-career-data.js', 'wealth-career-data-2.js', 'wealth-career-data-3.js', 'wealth-career-jobs.js', 'wealth-career-roles.js', 'wealth-career.js', 'region-data.js', 'region-reading-data.js', 'region-reading.js', 'wish-spots.js', 'weapon-data.js', 'weapon.js', 'job-weapon.js'].forEach(load);
['report/v2/saju-data.js', 'report/v2/reading-feature-data-1.js', 'report/v2/reading-feature-data-2.js', 'report/v2/reading-feature.js', 'report/v2/topic-deep.js'].forEach(load);
const M = globalThis.Manse, R = globalThis.ReportV2, TD = R.TopicDeep, RF = R.ReadingFeature;
const fails = []; const ok = (c, m) => { if (!c && fails.length < 30) fails.push(m); };
const BAD = /undefined|NaN|\[object|null점|function \(/;

// 1 등급 구간·이름 = 공용 기준 luck-grade.js(만세력 index.html 도 같은 모듈을 쓴다)
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), LG = globalThis.MantraLuckGrade;
ok(/const SIG_CUTS = LG\.SIG_CUTS;/.test(html) && JSON.stringify(TD.SIG_CUTS) === JSON.stringify(LG.SIG_CUTS), '등급 구간이 만세력·공용 기준과 다름');
ok(['좋음', '무난', '조심'].every((n, i) => TD.sig('love', [90, 55, 10][i]).n === n), '등급 이름이 3단계(좋음·무난·조심)가 아님');
// 2 계획한 장이 reading-feature SPEC 에 붙었고, 기존 조각은 남아 있음
Object.keys(TD.PLAN).forEach(id => ok(RF.SPEC[id] && RF.SPEC[id].parts.some(p => /^td:/.test(p.custom || '')), 'SPEC 연결 없음 ' + id));
ok(RF.SPEC.timeline_wealth_06.parts[0].custom === 'timing', '기존 조각(재물 큰돈 TOP3)이 앞에 그대로 있어야 함');
ok(!TD.ready, '스위치 기본 꺼짐');

let seed = 11; const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
const N = +process.argv[2] || 40, now = Date.UTC(2026, 10, 6, 3);
const mk = (y, mo, d, h, g) => { const ch = M.compute({ year: y, month: mo, day: d, hour: h, minute: 0, calendar: 'solar', leap: false, gender: g, city: '서울' }); return { M, ch, sd: R.SajuData.build(ch, { now }), now, name: '테스트', assets: {} }; };
const parts = Object.keys(TD.PLAN).flatMap(id => TD.PLAN[id][1].map(p => [id, p]));

// 3 꺼짐 → null
{ const H = mk(1992, 6, 23, 1, 'M'); parts.forEach(([id, p]) => ok(TD.render(p, H, id) === null, '꺼졌는데 그려짐 ' + id + ' ' + p.custom)); }

// 4 켜짐: 등록 장소(출처 포함) 3곳을 주입
const spots = [
  { id: 'ts1', name: '시험 산', type: 'mountain', lat: 35.1, lon: 128.9, tags: ['wealth'], source: { name: '시험 출처', url: 'https://example.org/a', checked: '2026-11-01' }, on: true },
  { id: 'ts2', name: '시험 사찰', type: 'temple', lat: 37.7, lon: 127.5, tags: ['career'], source: { name: '시험 출처', url: 'https://example.org/b', checked: '2026-11-01' }, on: true },
  { id: 'ts3', name: '시험 바다', type: 'sea', lat: 34.8, lon: 126.4, tags: ['love', 'general'], source: { name: '시험 출처', url: 'https://example.org/c', checked: '2026-11-01' }, on: true }];
TD._force(true, spots);
const nullCount = {};
for (let i = 0; i < N; i++) {
  const H = mk(1950 + Math.floor(rnd() * 58), 1 + Math.floor(rnd() * 12), 1 + Math.floor(rnd() * 28), Math.floor(rnd() * 24), rnd() < .5 ? 'M' : 'F');
  parts.forEach(([id, p]) => {
    const out = TD.render(p, H, id), k = p.custom + (p.key ? ':' + p.key : '');
    if (out == null) { nullCount[k] = (nullCount[k] || 0) + 1; return; }
    ok(!BAD.test(out.replace(/<[^>]+>/g, ' ')), `깨진 값 ${id} ${k}: ` + (out.replace(/<[^>]+>/g, ' ').match(BAD) || [])[0]);
    ok(/class="dp-embed dp td-blk"/.test(out), '블록 틀 없음 ' + k);
  });
}
// house 는 집 정보가 없으면 그리지 않는다(2026-12-07: 만세력 입력 안내 없앰). wish 는 장소가 있으니 항상 그려져야 한다. 다른 블록도 null 이면 안 된다.
delete nullCount['td:house'];
Object.keys(nullCount).forEach(k => ok(false, `그려지지 않은 블록 ${k} ${nullCount[k]}/${N}`));

// 5 그래프 지표: 막대 색이 등급 함수와 같고, TOP3·가장 조심할 해가 있다
{ const H = mk(1992, 6, 23, 1, 'M'), out = TD.render({ custom: 'td:sub', key: 'windfall' }, H, 'timeline_wealth_06');
  ok(/TOP 3/.test(out) && /가장 조심할 해/.test(out), '횡재운: TOP3·조심할 해');
  const se = M.seunRange(H.ch, 2026, 2026)[0], v = Math.round(M.evaluateDomainLuck(H.ch, se, 'seun').windfall.score), s = TD.sig('windfall', v);
  const el = globalThis.MantraLuckTheme.mainEl(M, se).el, hj = globalThis.MantraLuckTheme.EL_H[el];
  ok(out.indexOf(v + ' · ' + hj + ' · ' + s.n) >= 0, '2026년 횡재 점수·오행·등급 표시 ' + v + ' ' + hj + ' ' + s.n);
  ok(/class="td-elleg"/.test(out) && out.indexOf('막대 색 = 그 시기에 두드러지는 기운(길흉 아님)') >= 0, '분야 지표 그래프 위 오행 범례(2026-11-25)'); }
// 6 궁합: 상대 없음 → 입력 폼 / 1명 → 점수 / 2명 → 순위
{ const H = mk(1992, 6, 23, 1, 'M');
  let o = TD.render({ custom: 'td:compat', rel: 'lover' }, H, 'timeline_love_05'); ok(/data-td-cpf/.test(o) && !/td-cps/.test(o), '상대 없음: 입력 폼');
  store['mantra-report-v1-partners'] = JSON.stringify([{ name: '서연', gender: 'F', calendar: 'solar', leap: false, year: 1984, month: 3, day: 2, hour: 10, minute: 0, hourUnknown: false, city: '서울', lon: 126.98, rel: 'lover' }]);
  o = TD.render({ custom: 'td:compat', rel: 'lover' }, H, 'timeline_love_05');
  const B = M.compute({ year: 1984, month: 3, day: 2, hour: 10, minute: 0, calendar: 'solar', leap: false, gender: 'F', lon: 126.98, timeMode: H.ch.input.timeMode, jasi: H.ch.input.jasi, sinsalBase: H.ch.input.sinsalBase, model: H.ch.input.model, school: H.ch.input.school, combinationMode: H.ch.input.combinationMode, climatePalaceMode: H.ch.input.climatePalaceMode });
  const sc = Math.round(globalThis.PairCompat.evaluate(M, H.ch, B, 'lover', {}).score);
  ok(new RegExp('td-cps">' + sc + '<').test(o), '궁합 점수가 PairCompat 과 같음 ' + sc);
  ok(/두 사주가 만나는 자리/.test(o) && /서연/.test(o), '궁합: 관계·이름');
  const list = JSON.parse(store['mantra-report-v1-partners']); list.push({ name: '민지', gender: 'F', calendar: 'solar', leap: false, year: 1995, month: 9, day: 14, hour: 12, minute: 0, hourUnknown: true, city: '서울', lon: 126.98, rel: 'lover' }); store['mantra-report-v1-partners'] = JSON.stringify(list);
  o = TD.render({ custom: 'td:compatRank', rel: 'lover' }, H, 'timeline_love_13'); ok(/>1위</.test(o) && />2위</.test(o), '궁합 순위 2명');
  delete store['mantra-report-v1-partners'];
  // 2026-12-07 만세력 궁합 탭 목록과 분리: 만세력에 저장한 상대는 풀이에 보이지 않는다
  store['mantra-manse-v1-partners'] = JSON.stringify([{ name: '만세력사람', gender: 'F', calendar: 'solar', year: 1984, month: 3, day: 2, hour: 10, minute: 0, rel: 'lover' }]);
  o = TD.render({ custom: 'td:compatRank', rel: 'lover' }, H, 'timeline_love_13'); ok(!/만세력사람/.test(o) && /data-td-cpf/.test(o) && !/만세력 ‘궁합’/.test(o), '만세력 궁합 목록을 읽지 않음');
  delete store['mantra-manse-v1-partners'];
  // 2026-12-07 인연운 궁합 장(love-compat)의 옛 목록은 한 번 합쳐 옮기고(중복 없이), 칩마다 × 지우기, 분·윤달 입력, 상대 성별 기본은 내 반대
  store['mantra-report-v1-partners'] = JSON.stringify([{ name: '서연', gender: 'F', calendar: 'solar', leap: false, year: 1984, month: 3, day: 2, hour: 10, minute: 0, hourUnknown: false, city: '서울', lon: 126.98, rel: 'lover' }]);
  store['mt_love_compat_partners'] = JSON.stringify([{ name: '서연', gender: 'F', calendar: 'solar', leap: false, year: 1984, month: 3, day: 2, hour: 10, minute: 0, hourUnknown: false, city: '서울', lon: 126.98, rel: 'lover' }, { name: '옛사람', gender: 'F', calendar: 'solar', leap: false, year: 1990, month: 5, day: 5, hour: 12, minute: 0, hourUnknown: true, city: '서울', lon: 126.98, rel: 'lover' }]);
  o = TD.render({ custom: 'td:compatRank', rel: 'lover' }, H, 'timeline_love_13');
  const merged = JSON.parse(store['mantra-report-v1-partners']);
  ok(merged.length === 2 && merged[1].name === '옛사람' && !('mt_love_compat_partners' in store) && /옛사람/.test(o), '옛 궁합 목록 합치기(중복 없이 한 번)');
  ok(/data-td-cpdel="timeline_love_13:1"/.test(o) && /name="minute"/.test(o) && /data-td-leap/.test(o), '칩 지우기·분·윤달 칸');
  ok(/<select name="gender"><option value="F" selected>/.test(o), '남자 사용자의 상대 성별 기본은 여');
  delete store['mantra-report-v1-partners']; }
// 6-2 2026-12-07 "여기는 명리적 근거랑 같이 보여줘야지": 명당·방향 순위 카드마다 명리 근거 접기, 쉬운 공통 문장에는 억부·조후 문장을 넣지 않음
{ const H = mk(1992, 5, 13, 0, 'M');
  for (const [blk, n] of [[{ custom: 'td:wish', wish: 'wealth' }, 3], [{ custom: 'td:dirs', kind: 'biz' }, 8]]) {
    const o = TD.render(blk, H, 'timeline_wealth_15'); if (process.env.TD_SHOW) console.log(o);
    const folds = o.match(/<details class="reading-why-fold td-basis"><summary>명리 근거 보기<\/summary>/g) || [];
    ok(folds.length === n, blk.custom + ' 카드마다 명리 근거 ' + folds.length + '/' + n);
    ok(/억부: (용신|희신|한신|구신|기신|해당 없음)/.test(o) && /조후: /.test(o) && /월령: /.test(o) && /일간 기준 십성: /.test(o) && /원국 비율: /.test(o), blk.custom + ' 근거 항목(십성·억부·조후·월령·비율)');
    if (blk.kind === 'biz') ok(/팔택: /.test(o), '사업장 방향: 팔택 근거');
    else { ok(/맞는 정도 \d+점 = 방위/.test(o), '명당: 점수 구성'); const note = (o.match(/<p class="td-note"><b>[^<]*곳에 공통으로<\/b>[^<]*<\/p>/) || [''])[0];
      const cards = o.split('<li class="td-rci').slice(1); ok(cards.length === n && cards.every(c => /<p class="td-rcp">[^<]{8,}<\/p>/.test(c)), '명당: 카드마다 이유 문장(나왔다 안 나왔다 하지 않음) ' + cards.filter(c => /td-rcp/.test(c)).length + '/' + cards.length);
      ok(!/위와 같은 이유로/.test(o), '명당: "위와 같은 이유" 대신 그 장소 이유'); ok(!/억부|조후/.test(note), '쉬운 공통 문장에 억부·조후 없음: ' + note); }
  } }
// 7 우리 집: 저장된 향이 있으면 현공 판정
{ const H = mk(1992, 6, 23, 1, 'M');
  let o = TD.render({ custom: 'td:house' }, H, 'timeline_remedy_04'); ok(o == null, '집 정보 없음: 블록 숨김(만세력 입력 안내 없음)');
  // 2026-12-07 만세력에 저장한 집 정보는 읽지 않는다(서로 다른 공간)
  store['mantra-space-v1'] = JSON.stringify({ home: [{ name: '우리 집', facing: 180, built: 2005, form: {}, hazards: [] }] });
  o = TD.render({ custom: 'td:house' }, H, 'timeline_remedy_04'); ok(o == null, '만세력 집 정보는 읽지 않음');
  delete store['mantra-space-v1'];
  o = TD.render({ custom: 'td:house' }, Object.assign({}, H, { space: { home: [{ name: '우리 집', facing: 180, built: 2005, form: {}, hazards: [] }] } }), 'timeline_remedy_04'); ok(/운 건물/.test(o) && /향 /.test(o) && !/만세력/.test(o), '풀이에 넘긴 집 정보로 현공 판정'); }
// 8 직업 TOP 10 = 직업 = 특기 × 쓰는 방식(job-weapon.js) 순서(2026-11-28, 주특기 미확정이면 wealth-career 순서)
{ const H = mk(1992, 6, 23, 1, 'M'), wc = globalThis.MantraWealthCareer.build(M, H.ch, {}), jw = globalThis.MantraJobWeapon.judge(M, H.ch, { n: 10 }), o = TD.render({ custom: 'td:jobs', n: 10 }, H, 'timeline_career_01');
  const names = (jw && jw.ok && jw.jobs.length ? jw.jobs : wc.s3.jobs).slice(0, 3).map(j => j.name); ok(names.every((n, i) => o.indexOf((i + 1) + '위</small><h4>' + n) >= 0), '직업 순위가 엔진 순서와 같음 ' + names.join(',')); ok(/나에게 맞는 갈래/.test(o), '직업 카드에 직무 갈래(2026-12-06 3판)'); }
// 8b 돈 버는 방식 순위(2026-12-06): 이끄는 기운이 기신·구신인 방식은 다른 방식이 있으면 1위로 거의 오지 않고, 위에 남으면 '오래 하려면' 안내
{ let n = 0, bad = 0, badBase = 0, noteOk = 0, noteN = 0;
  for (let i = 0; i < 300; i++) { const H = mk(1950 + (i * 7) % 55, 1 + (i * 5) % 12, 1 + (i * 11) % 28, (i * 3) % 24, i % 2 ? 'M' : 'F'), rows = TD.incomeRows(H); if (!rows) continue; n++;
    if (rows[0].burden && rows.some(r => !r.burden)) bad++; if (rows.slice().sort((a, b) => b.base - a.base)[0].burden) badBase++;
    if (i % 25 === 0) { const o = TD.render({ custom: 'td:income' }, H, 'timeline_wealth_04'); if (rows.slice(0, 3).some(r => r.burden)) { noteN++; if (/오래 하려면/.test(o)) noteOk++; } ok(!BAD.test(o || ''), '돈 버는 방식 깨진 값'); } }
  console.log(JSON.stringify({ income: { n, top1Burden: bad, before: badBase, noteOk, noteN } }));
  ok(n >= 290 && bad <= n * 0.15, '돈 버는 방식 1위가 부담 기운 ' + bad + '/' + n); ok(noteOk === noteN, '오래 하려면 안내 ' + noteOk + '/' + noteN); }
// 9 같은 입력 → 같은 결과
{ const a = mk(1985, 3, 14, 9, 'F'), b = mk(1985, 3, 14, 9, 'F'); parts.forEach(([id, p]) => ok(TD.render(p, a, id) === TD.render(p, b, id), '결정론 ' + id + ' ' + p.custom)); }
// 10 reading-feature 연결: Deep 이 없으면 build 는 null(기존 동작), render 경로는 SPEC 에서 td: 조각만 처리
ok(typeof RF.build === 'function', 'reading-feature build');

// 지표 풀이(2026-11-25): 분야 그래프 풀이가 그 지표 말로 — 등급 분포 줄·등급별 한 줄(gradeLine)·오행을 지표 말로(readDomain)·가장 약한 때 이름이 등급과 맞음
{ const LT = globalThis.MantraLuckTheme, LGm = globalThis.MantraLuckGrade, KEYS = ['windfall', 'business', 'job', 'move', 'career', 'marriage', 'family', 'child', 'social', 'noble', 'study', 'estate', 'wealth', 'love'];
  let nAll = 0;
  for (let i = 0; i < 6; i++) { const H = mk(1958 + i * 9, 1 + (i * 5) % 12, 2 + (i * 7) % 26, (i * 5) % 24, i % 2 ? 'M' : 'F');
    for (const key of KEYS) for (const scope of ['year', 'month']) { const out = TD.render({ custom: 'td:sub', key, scope }, H, 'x'); if (!out) continue; nAll++;
      const txt = out.replace(/<[^>]+>/g, ' ');
      ok(/등급:/.test(txt) && /기운\s*—/.test(txt) && !/근거: 원국/.test(txt), '등급 분포·지표 말 ' + key + ' ' + scope);
      ok(!BAD.test(out), '깨진 값 ' + key);
      const gl = ['good', 'ok', 'care'].map(g => LT.gradeLine(key, g)); ok(gl.some(t => txt.indexOf(t) >= 0), '등급별 한 줄 ' + key);
      const hasCare = /가장 조심할 (해|달)/.test(txt), weak = /상대적으로 가장 약한 (해|달)/.test(txt); ok(hasCare !== weak, '가장 약한 때 이름 하나 ' + key);
      const m = txt.match(/(가장 조심할|상대적으로 가장 약한) (해|달)\s*:\s*[^:]{1,16}?\s(좋음|무난|조심)/); ok(m && ((m[1] === '가장 조심할') === (m[3] === '조심')), '가장 약한 때 이름이 등급과 맞음 ' + key + ' ' + (m && m[0]));
      ok(!/해가 없어, 상대적으로 높은 달|달이 없어, 상대적으로 높은 해/.test(txt), '조사·단위 ' + key);
    } }
  ok(nAll > 100, '지표 풀이 렌더 수 ' + nAll);
  // reading-feature 재물·인연 순위: 이유 앞에 등급별 한 줄
  const H = mk(1990, 3, 15, 14, 'F'), RFm = R.ReadingFeature;
  for (const kind of ['wealth', 'love']) { const rows = RFm.rank(M, H.ch, now, kind, 'year'); ok(rows && rows.length >= 3, '순위 ' + kind);
    (rows || []).slice(0, 3).forEach(r => { const g = ['good', 'ok', 'care'].map(k => LT.gradeLine(kind, k)); ok(g.some(t => r.why.indexOf(t) === 0), '순위 이유가 등급 한 줄로 시작 ' + kind + ' ' + r.why); }); }
  ok(/LTm\.gradeLine\(kind,gk\)/.test(fs.readFileSync(path.join(root, 'report/v2/reading-feature.js'), 'utf8')), 'reading-feature 연결');
  ok(/<script src="\/luck-grade\.js[^"]*"><\/script><script src="\/luck-element-theme\.js/.test(fs.readFileSync(path.join(root, 'report/v2/index.html'), 'utf8')), '상세풀이에 등급 모듈'); }
// 시기별 일의 형태(2027-01-02): 같은 책에서 앞 장이 먼저 말한 문장이라도 시기 칸은 비지 않는다(fact-once 와 함께)
{ load('job-weapon.js'); load('report/v2/fact-once.js'); const FO = R.FactOnce; let nCards = 0;
  for (const [y, mo, d, h, g] of [[1988, 5, 14, 9, 'M'], [1995, 11, 3, 22, 'F'], [1979, 2, 20, 12, 'F'], [2000, 8, 8, 4, 'M'], [1992, 3, 27, 15, 'M']]) { const H = mk(y, mo, d, h, g);
    FO.reset(); ['now', 'side', 'move', 'plan', 'money', 'late'].forEach(view => { const out = TD.render({ custom: 'td:periods', view }, H, 'v_' + view); if (!out) return;
      const left = out.replace(/(<(p|li)\b[^>]*>)((?:<span[^>]*>[^<]*<\/span>)?)([^<]+)(<\/\2>)/g, (m, open, tag, lab, txt) => /data-keep/.test(open) || FO.uniq(H.sd, txt, 'v_' + view).trim() ? m : '');
      left.split('rk-card dp-job">').slice(1).forEach(c => { nCards++; ok(/직장\? 사업\?/.test(c) && /이때 할 일/.test(c), '시기 칸이 비었음 ' + y + ' ' + view); }); }); }
  ok(nCards > 60, '시기 칸 수 ' + nCards);
  ok(!/cons\.push\('주특기/.test(fs.readFileSync(path.join(root, 'weapon.js'), 'utf8')), '상세풀이로 나가는 제약 문장에 옛 말 주특기'); }
if (fails.length) { console.log('실패 ' + fails.length + '건'); fails.forEach(f => console.log('  ' + f)); process.exit(1); }
console.log(`모든 검증 통과 · 사주 ${N}명 × 블록 ${parts.length}개 · 꺼짐/켜짐 · 등급 구간 · 궁합 · 현공 · 직업 순위 · 결정론`);
