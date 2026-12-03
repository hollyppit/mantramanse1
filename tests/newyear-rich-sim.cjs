// 신년운세 보강(2026-12-04, texts/saju-rich.js) 검증: 장별 최소 분량, 문장 반복 0, undefined 0, 금지 표현, 흐름과 문구의 모순, rich:false 면 예전 구성.
const assert = require('assert/strict');
require('../report/newyear/node-loader.js');
const C = globalThis.NewyearCompose, Q = require('../report/newyear/quality.js'), R = globalThis.NewyearRich;
assert.ok(R, 'NewyearRich 로드');

// 1) 문안 자체: 모든 문자열이 품질 검사 통과, 일간 10 × 분야 4 빠짐없음
const STEMS = '甲乙丙丁戊己庚辛壬癸'.split('');
const walk = (v, path, f) => { if (typeof v === 'string') return f(v, path); if (Array.isArray(v)) return v.forEach((x, i) => walk(x, path + '[' + i + ']', f)); if (v && typeof v === 'object') for (const k of Object.keys(v)) walk(v[k], path + '.' + k, f); };
let nText = 0;
walk({ ...R, DM_KEY: {} }, 'R', (t, p) => { nText++; const bad = Q.checkText(t, 'situation'); assert.deepEqual(bad, [], p + ': ' + bad.join(',') + ' — ' + t); assert.ok(!/undefined|null|NaN|\{\w+\}/.test(t), p); });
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
for (const [mode, opt] of [['public', { monthStyle: 'premium', deepApproved: true }], ['preview', {}]]) {
  for (const b of people) {
    const r = C.compose({ birth: b, targetYear: 2027, mode, ...opt });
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
      if (mode === 'public') assert.ok(n >= MIN[c.id], `${c.id} 분량 ${n} < ${MIN[c.id]} (${JSON.stringify(b)})`);
    }
    // 금지 표현(조합 결과 전체)
    const probs = Q.checkReading(C.sentences(r)).filter(x => x.kind !== '같은 풀이 안 반복');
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
      const pool = R.TIPS[key][c.level] || R.TIPS[key].mid;
      const hit = pool.filter(t => tips.includes(t)); assert.ok(hit.length === 3 && tips.split('\n').every(t => hit.includes(t)), key + ' 등급(' + c.level + ')과 다른 조언: ' + tips);
      if (mode === 'public') assert.ok(c.sections.some(s => s.id === 'me') && c.sections.some(s => s.id === 'quarters'), key + ' 보강 절');
    }
    if (mode === 'public') {
      const total = r.chapters.find(c => c.id === 'total');
      assert.equal(total.sections[1].id, 'me', '총운 둘째 절 = 나에게 정미년은');
      // 월마다 재물·일·관계·건강 네 줄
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

console.log('newyear-rich-sim: OK — 문안 ' + nText + '줄, 200명 × 2갈래, 일간 ' + stems.size + '개');
