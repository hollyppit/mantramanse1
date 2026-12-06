// 신년운세 보강(2026-12-04, texts/saju-rich.js) 검증: 장별 최소 분량, 문장 반복 0, undefined 0, 금지 표현, 흐름과 문구의 모순, rich:false 면 예전 구성.
const assert = require('assert/strict');
require('../report/newyear/node-loader.js');
const C = globalThis.NewyearCompose, Q = require('../report/newyear/quality.js'), R = globalThis.NewyearRich;
assert.ok(R, 'NewyearRich 로드');

// 1) 문안 자체: 모든 문자열이 품질 검사 통과, 일간 10 × 분야 4 빠짐없음
const STEMS = '甲乙丙丁戊己庚辛壬癸'.split('');
const walk = (v, path, f) => { if (typeof v === 'string') return f(v, path); if (Array.isArray(v)) return v.forEach((x, i) => walk(x, path + '[' + i + ']', f)); if (v && typeof v === 'object') for (const k of Object.keys(v)) walk(v[k], path + '.' + k, f); };
let nText = 0;
walk({ ...R, DM_KEY: {}, MONTH_ROW_TONE: {} }, 'R', (t, p) => { nText++; const bad = Q.checkText(t, 'situation'); assert.deepEqual(bad, [], p + ': ' + bad.join(',') + ' — ' + t); assert.ok(!/undefined|null|NaN|\{\w+\}/.test(t), p); });
// 2026-12-06 MONTH_ROW_TONE: 이달 네 가지 문장마다의 결(g·m·w) — MONTH_ROW 와 같은 모양(판 수까지)이어야 화면 색이 문장과 맞는다
for (const k of Object.keys(R.MONTH_ROW)) for (const tg of Object.keys(R.MONTH_ROW[k])) { const tv = R.MONTH_ROW_TONE[k] && R.MONTH_ROW_TONE[k][tg]; assert.ok(tv && tv.length === R.MONTH_ROW[k][tg].length && tv.every(x => /^[gmw]$/.test(x)), '결 표 모양: ' + k + '.' + tg); }
for (const s of STEMS) {
  assert.equal(R.DM_YEAR[s].length, 4, s + ' DM_YEAR 4문장');
  for (const d of ['wealth', 'career', 'love', 'health']) for (const k of ['text', 'scene', 'advice']) assert.ok(R.DM_DOMAIN[s][d][k], s + d + k);
}
for (const area of Object.keys(R.MONTH_ROW)) for (const tg of ['비견', '겁재', '식신', '상관', '편재', '정재', '편관', '정관', '편인', '정인']) assert.equal(R.MONTH_ROW[area][tg].length, 2, area + tg);
// 문안끼리 같은 문장이 두 번 들어 있지 않게
const allSent = new Map();
walk(R, 'R', (t, p) => t.split(/(?<=[.?!])\s+/).forEach(x => { const k = x.replace(/\s+/g, ''); if (k.length < 12) return; assert.ok(!allSent.has(k), '문안 중복: ' + x + ' @' + p + ' / ' + allSent.get(k)); allSent.set(k, p); }));

// 2) 200명: 운영 설정(public + 월별 심화)과 미리보기(classic) 두 갈래
const people = [];
for (let i = 0; i < 200; i++) people.push({ year: 1940 + (i * 7) % 70, month: 1 + (i * 5) % 12, day: 1 + (i * 11) % 28, hour: (i * 3) % 24, minute: (i * 13) % 60, gender: i % 2 ? 'F' : 'M', calendar: 'solar' });
const sentOf = t => String(t).split(/\n|(?<=[.?!])\s+/).map(x => x.trim()).filter(x => x.replace(/[\s·—-]/g, '').length > 3);
const MIN = { open: 9, total: 22, wealth: 20, career: 20, love: 20, health: 28, months: 90, peak: 15, action: 14 };   // 보강 전 최대: 10·36·11·14·14·20·79·13·14
const OLD = { wealth: 14, career: 14, love: 14 };
const stems = new Set();
// prod: 운영처럼 괘 해석이 검수 완료(reviewed)이고 월별 심화가 켜진 상태 — 심화 월 카드·괘 분야 절까지 검사
for (const [mode, opt] of [['public', { monthStyle: 'premium', deepApproved: true }], ['preview', {}], ['prod', { monthStyle: 'premium', deepApproved: true }]]) {
  if (mode === 'prod') for (const g in globalThis.TojeongModern) globalThis.TojeongModern[g].status = 'reviewed';
  for (const b of people) {
    const r = C.compose({ birth: b, targetYear: 2027, mode: mode === 'prod' ? 'public' : mode, ...opt });
    stems.add(r.saju.natal.dayMaster.stem);
    const seen = new Map();
    for (const c of r.chapters) {
      const ps = [...(c.paras || [])]; (c.sections || []).forEach(s => ps.push(...s.paras)); (c.months || []).forEach(m => { ps.push(...m.paras); if (m.saju) ps.push(...m.saju.paras); });
      let n = 0;
      for (const p of ps) {
        assert.ok(typeof p.text === 'string' && p.text.trim(), c.id + ' 빈 문단');
        assert.ok(!/undefined|null|NaN|\{\w+\}|\[object/.test(p.text + (p.label || '')), c.id + ' 값 빠짐: ' + p.text);
        const ss = sentOf(p.text); n += ss.length;
        if (['tojeong', 'basis', 'note'].includes(p.role)) continue;
        for (const x of ss) {
          const k = x.replace(/\s+/g, '');
          if (k.length < 14) continue;
          assert.ok(!seen.has(k), `같은 풀이 안 문장 반복(${mode}, ${JSON.stringify(b)}): ${x} — ${seen.get(k)} / ${c.id}`);
          seen.set(k, c.id);
        }
      }
      if (mode !== 'preview') assert.ok(n >= MIN[c.id], `${c.id} 분량 ${n} < ${MIN[c.id]} (${JSON.stringify(b)})`);
    }
    // 좋은 점·조심할 점: 항목 수만큼 화면에서 줄이 나뉘어야 함(마침표 없는 항목이 한 덩어리로 붙던 문제)
    const tsec = r.chapters.find(c => c.id === 'total').sections.find(x => x.id === 'tojeong'), md = (globalThis.TojeongModern || {})[r.tojeong.gua];
    if (md && mode === 'preview') for (const role of ['good', 'caution']) { const pp = tsec.paras.find(x => x.role === role); if (pp && (md[role] || []).length > 1) assert.ok(pp.text.split(/(?<=[.!?])\s+/).length >= md[role].length,r.tojeong.gua + ' ' + role + ' 줄 나눔: ' + pp.text); }
    // 나이대 맞춤(3차 검토): 65세 이상에게 직장·학교 장면, 20세 미만에게 월급·승진·퇴사 같은 어른 생활 장면이 남지 않게
    const ageY = 2027 - b.year, AGE_ODD = ageY >= 65 ? /취업 준비|입사|(?<![가-힣])신입|승진|이직|면접 |중간고사|신학기|팀 개편|야근|윗사람|퇴근|상사|부서|인사이동|시제품|포트폴리오|연봉|회식/ : ageY < 20 ? /월급|연봉|승진|퇴사|이직|상사|회사|퇴근|야근|팀 개편|부서|연말정산|종합소득세|카드값|카드 할부|전세|대출|연차|보너스|거래처|부업/ : null;
    if (AGE_ODD) C.sentences(r).filter(x => !['tojeong', 'basis', 'note', 'good', 'caution', 'symbol'].includes(x.role)).forEach(x => assert.ok(!AGE_ODD.test(x.text), ageY + '세에 안 맞는 장면: ' + x.text));
    // 금지 표현(조합 결과 전체)
    const titles = new Set(r.chapters.flatMap(c => (c.months || []).map(m => m.hook)).filter(Boolean));   // 월 카드 제목(「재물이 들어오는 달」)은 문장이 아니다
    const probs = Q.checkReading(C.sentences(r)).filter(x => x.kind !== '같은 풀이 안 반복' && !titles.has(x.text));
    assert.deepEqual(probs, [], JSON.stringify(probs.slice(0, 2)));
    // 모순: 여는 장 엮음 문장이 올해 흐름과 맞는지
    const open = r.chapters[0].paras.map(p => p.text).join(' '), band = r.saju.year.band;
    if (band === '부담' || band === '주의') assert.ok(!/사주 흐름도 밀어주는|사주 흐름은 밀어주는|사주 흐름이 밀어주는/.test(open), '조심하는 해인데 밀어준다고 함');
    if (band === '순풍') assert.ok(!/사주 흐름은 조심을|사주 흐름도 조심을/.test(open), '순풍인데 조심이라고 함');
    // 모순: 결정적 시기 — 조심할 때에 '같이 밀어주는' 이 붙지 않음
    const peak = r.chapters.find(c => c.id === 'peak');
    const lowStart = peak.paras.findIndex(p => /^가장 조심할 때/.test(p.text));
    peak.paras.slice(lowStart).forEach(p => assert.ok(!/같이 밀어주는 때/.test(p.text), '조심할 때에 밀어준다는 말'));
    peak.paras.slice(0, lowStart).forEach(p => assert.ok(!/같이 조심을 말하는 때/.test(p.text), '힘 실리는 때에 조심 일치'));
    // 분야 장: 이렇게 해 보세요는 등급에 맞는 묶음에서만
    for (const key of ['wealth', 'career', 'love', 'health']) {
      const c = r.chapters.find(x => x.id === key), tips = c.sections.find(s => s.id === 'tips').paras[0].text;
      const age = 2027 - b.year, amap = R.AGE[age >= 65 ? 'senior' : age < 20 ? 'young' : ''] || {};
      const pool = (R.TIPS[key][c.level] || R.TIPS[key].mid).map(t => t.split(/(?<=[.!?])\s+/).map(x => amap[x] || x).join(' '));   // 나이대 맞춤으로 바뀐 조언도 같은 묶음
      const hit = pool.filter(t => tips.includes(t)); assert.ok(hit.length === 3 && tips.split('\n').every(t => hit.includes(t)), key + ' 등급(' + c.level + ')과 다른 조언: ' + tips);
      if (mode !== 'preview') assert.ok(c.sections.some(s => s.id === 'me') && c.sections.some(s => s.id === 'quarters'), key + ' 보강 절');
    }
    if (mode !== 'preview') {
      const total = r.chapters.find(c => c.id === 'total');
      assert.equal(total.sections[1].id, 'me', '총운 둘째 절 = 나에게 정미년은');
      // 전수 검토(2026-12-04): 해요체·쉬운 날짜·건강 안 사고 절·끝 요약
      const allText = C.sentences(r).filter(x => x.role !== 'tojeong').map(x => x.text).join('\n');
      assert.ok(!/입니다\.|습니다\./.test(allText), '합니다체 남음: ' + (allText.match(/[^\n.]*(입니다|습니다)\./) || [''])[0]);
      assert.ok(!/\d{4}-\d\d-\d\d/.test(allText), '숫자 날짜(2027-06-06) 남음: ' + (allText.match(/[^\n]*\d{4}-\d\d-\d\d[^\n]*/) || [''])[0]);
      assert.ok(r.chapters.find(c => c.id === 'health').sections.some(x => x.id === 'safety'), '건강: 사고·안전 절');
      assert.ok(r.chapters.find(c => c.id === 'action').paras.some(x => x.label === '올해를 한 장으로'), '행동 지침: 올해를 한 장으로');
      // 월마다 재물·일·관계·건강 네 줄
      // 2차 검토(2026-12-04): 건강 등급 뒤집힘·분기 할 일 반복·계절 문장 달 어긋남
      const hc = r.chapters.find(c => c.id === 'health');
      if (/부담/.test(hc.band)) assert.notEqual(hc.level, 'high', '건강 부담 높음인데 좋은 문안: ' + hc.band);
      const aq = r.chapters.find(c => c.id === 'action').paras.find(p => p.label === '분기별로 할 일');
      if (aq) { const ts = aq.text.split('\n').map(l => l.replace(/^[^:]+:\s*/, '')); assert.equal(new Set(ts).size, ts.length, '분기 할 일 반복: ' + aq.text); }
      const SEASON_M = { 1: /^1월은/, 2: /^2월은/, 3: /^3월은/, 4: /^4월은/, 5: /^5월은/, 6: /^6월은/, 7: /^7월은/, 8: /^8월은/, 9: /^9월은/, 10: /^10월은/, 11: /^11월은/, 12: /^12월은/ };
      r.chapters.find(c => c.id === 'months').months.forEach(m => { const sc = m.paras.find(p => p.role === 'scene' && /^\d+월은/.test(p.text)); if (!sc) return; const [y1, m1, d1] = m.solar.split(' ~ ')[0].split('-').map(Number), [y2, m2, d2] = m.solar.split(' ~ ')[1].split('-').map(Number); const mid = new Date((Date.UTC(y1, m1 - 1, d1) + Date.UTC(y2, m2 - 1, d2)) / 2).getUTCMonth() + 1; assert.ok(SEASON_M[mid].test(sc.text), m.label + ' 계절 문장 달 어긋남: ' + sc.text); });
      for (const k of ['career', 'love']) { const tj = (r.chapters.find(c => c.id === k).sections.find(x => x.id === 'tojeong') || { paras: [] }).paras.map(p => p.text).join(' '); assert.ok(!/한 해 풀이에서[^」]*「[^」]*재물/.test(tj), k + ' 장에 돈 문장: ' + tj); }
      r.chapters.find(c => c.id === 'months').months.forEach(m => { const rows = m.paras.find(p => p.role === 'rows'); assert.ok(rows, m.label + ' 네 줄'); ['재물 —', '일 —', '관계 —', '건강 —'].forEach(h => assert.ok(rows.text.includes(h), m.label + h)); });
    }
  }
}
assert.equal(stems.size, 10, '일간 10개 모두 검사');

// 3) rich:false 면 예전 구성(분야 장 절 없음, 총운 절 5개)
const old = C.compose({ birth: people[0], targetYear: 2027, mode: 'preview', rich: false });
assert.deepEqual(old.chapters.find(c => c.id === 'total').sections.map(s => s.id), ['core', 'tojeong', 'compare', 'opportunity', 'change']);
for (const k of Object.keys(OLD)) assert.ok(!old.chapters.find(c => c.id === k).sections, k + ' 예전엔 절 없음');
assert.ok(old.chapters.find(c => c.id === 'months').months.every(m => !m.paras.some(p => p.role === 'rows')));

// 4) 월 심화 핵심어: '비록 좋으나(財數雖吉)'는 재물 좋음, '得而難聚'처럼 다시 뒤집으면 나쁨
const MT = globalThis.TojeongMonthMotif, kw = ph => MT.readPhrase(ph).map(h => h.k.id + ':' + h.pol);
assert.ok(kw(['財數雖吉', '身上有憂']).includes('jae:pos'), '財數雖吉 → 재물 좋음');
assert.ok(kw(['雖有得財', '得而難聚']).includes('jae:neg'), '得而難聚 → 재물 나쁨');
assert.ok(kw(['雖得財利', '別無所得']).includes('jae:neg'), '別無所得 → 재물 나쁨');

console.log('newyear-rich-sim: OK — 문안 ' + nText + '줄, 200명 × 3갈래, 일간 ' + stems.size + '개');
