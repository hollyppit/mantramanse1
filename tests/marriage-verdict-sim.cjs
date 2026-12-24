// 결혼·독신·자녀 판정(marriage-verdict.js) 검사 — 2026-12-16
//  사람 300명: 판정이 고르게 나뉨, 상세풀이 문장은 % ·단정어 없음, 낮은 판정엔 '아예 ~ 아니에요' 덧붙임, 만세력 문장은 명리 용어 포함, 엔진 결과 불변
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..'); global.window = global;
for (const f of ['engine.js', 'luck-grade.js', 'report/v2/saju-data.js', 'marriage-verdict.js']) vm.runInThisContext(fs.readFileSync(path.join(root, f), 'utf8'), { filename: f });
const M = global.Manse, V = global.MantraMarriage;
const BAN = /%|반드시|무조건|확정|틀림없|절대/;
const strip = h => h.replace(/<details[\s\S]*?<\/details>/g, ' ').replace(/<[^>]+>/g, ' ');
const cnt = {}; const tick = k => { cnt[k] = (cnt[k] || 0) + 1; };
let n = 0;
for (let i = 0; i < 300; i++) {
  const y = 1958 + (i * 7) % 47, m = 1 + (i * 5) % 12, d = 1 + (i * 11) % 28, h = (i * 3) % 24, g = i % 2 ? 'M' : 'F';
  const inp = { year: y, month: m, day: d, hour: h, minute: 0, calendar: 'solar', gender: g, city: '서울' };
  const ch = M.compute(inp); if (!ch) continue; n++;
  const before = JSON.stringify(ch.pillars) + JSON.stringify(ch.relations);
  const sd = global.ReportV2.SajuData.build(ch, { now: Date.UTC(2026, 11, 16) });
  const v = V.build(M, ch, sd); assert(v, '판정 없음 ' + i);
  // 2026-12-16 이혼 조심·재혼 시기·시기 한눈에
  if (v.remarry.lv === 'low') assert(!v.remarry.divYears.length && !v.remarry.years.length, '변동 적은데 이혼 시기 ' + i);
  v.remarry.divYears.forEach(d => assert(d.age >= 22 && d.s >= 3 && d.why.length, '이혼 조심 해 ' + i));
  v.remarry.years.forEach(r => assert(v.remarry.divYears.length && r.y > v.remarry.divYears[0].y && !v.remarry.divYears.some(d => d.y === r.y), '재혼 시기 순서 ' + i));
  if (v.remarry.divYears.length) tick('이혼 조심 있음'); if (v.remarry.years.length) tick('재혼 시기 있음');
  { const hc = V.consultHtml(v); assert(hc.includes('시기 한눈에'), '시기 한눈에 없음 ' + i);
    const sig = hc.slice(0, hc.indexOf('시기 한눈에')); assert(!/mv-k">(세운 위기|세운 길|결혼 적기|자녀 적기|자녀 위험|바람 조심 해|대운 흐름)</.test(sig), '시기 줄이 신호 목록에 남음 ' + i);
    v.remarry.divYears.forEach(d => assert(hc.includes('<span class="mv-ty">' + d.y + '<'), '이혼 조심 해 표시 없음 ' + i)); }
  assert.strictEqual(JSON.stringify(ch.pillars) + JSON.stringify(ch.relations), before, '엔진 결과가 바뀜');
  ['marry', 'alone', 'remarry', 'child'].forEach(k => tick(k + '.' + v[k].lv)); tick('form.' + v.marry.form.lv); tick('times.' + v.marry.times); tick('kids.' + v.child.count);
  const plain = V.plainHtml(v), txt = strip(plain);
  assert(!BAN.test(txt), '상세풀이 금지어 ' + (txt.match(BAN) || [])[0] + ' #' + i);
  assert(/결혼은 할까/.test(txt) && /자녀는 생길까/.test(txt), '두 상자');
  assert(/결혼하면 어떻게 살까/.test(txt) && /후배·부하·제자/.test(txt), '생활 모양·아랫사람');
  if (v.alone.lv === 'high' || v.marry.lv === 'low') assert(/아예 못 한다는 뜻은 아니에요/.test(txt), '독신 높음인데 덧붙임 없음 #' + i);
  if (v.child.lv === 'low') assert(/아예 없다는 뜻은 아니에요/.test(txt), '자녀 낮음인데 덧붙임 없음 #' + i);
  assert(/옛 명리 방식/.test(txt) && /병원/.test(txt), '오해 방지 안내');
  const con = V.consultHtml(v).replace(/<[^>]+>/g, ' ');
  { const ch2 = V.consultHtml(v).replace(/<[^>]+>/g, ' '); ['어떤 배우자', '배우자 기질', '배우자 생김새', '배우자 마음', '음양이십오인', '부부 사이', '배우자 능력', '만나는 곳', '나이 차', '배우자 직업', '배우자 집안', '아들', '딸', '자녀 재능', '자녀와 관계'].forEach(k => { if (!ch2.includes(k)) { console.error('FAIL 유형 줄 없음 ' + k); process.exit(1); } }); if (/undefined/.test(ch2)) { console.error('FAIL undefined'); process.exit(1); }
    const ph = V.plainHtml(v, { basis: () => '' }).replace(/<[^>]+>/g, ' '); if (/어떤 배우자|자녀 재능|자녀와 관계|善欺紿人|배우자 생김새|고부|만나는 곳/.test(ph)) { console.error('FAIL 상세풀이에 유형 줄'); process.exit(1); } }
  // 바람기는 만세력(상담자용)에만: 상세풀이 쉬운 말에는 바람·외도 말이 없어야 한다
  if (!/바람기/.test(con) || !/배우자 외도/.test(con) || !/바람 조심/.test(con)) { console.error('FAIL affair rows'); process.exit(1); }
  if (/바람|외도|도화/.test(strip(V.plainHtml(v, { basis: function (x) { return x; } })))) { console.error('FAIL affair leaked to plain'); process.exit(1); }
  assert(/배우자성 (재성|관성)/.test(con) && /결혼 횟수/.test(con) && /부부 생활/.test(con) && /시기 한눈에/.test(con) && /아랫사람/.test(con), '만세력 항목');
  assert(!/아예 못 한다는/.test(con), '만세력은 완곡어 없이');
  v.marry.years.forEach(x => assert(!v.marry.bad.some(b => b.y === x.y), '결혼 적기와 위기 해가 겹침 ' + x.y));
  v.marry.years.concat(v.child.years, v.marry.good, v.marry.bad).forEach(x => assert(x.y >= 2026 && x.age > 0, '해·나이'));
}
assert(n >= 290, '사람 수');
for (const k of ['marry', 'alone', 'child']) for (const lv of ['high', 'mid', 'low']) assert((cnt[k + '.' + lv] || 0) >= n * 0.08, k + '.' + lv + ' 너무 적음 ' + (cnt[k + '.' + lv] || 0));
for (const lv of ['apart', 'own', 'together']) assert((cnt['form.' + lv] || 0) >= n * 0.1, 'form.' + lv);
// 2026-12-25 두 사람 나란히 비교(만세력 궁합 탭): 한 사람 카드의 항목·시기가 빠짐없이 같은 문장으로, 겹치는 해 표시가 자료와 맞음
{
  const of = i => { const inp = { year: 1960 + (i * 7) % 45, month: 1 + (i * 5) % 12, day: 1 + (i * 11) % 28, hour: i % 9 === 0 ? null : (i * 3) % 24, minute: 0, calendar: 'solar', gender: i % 3 ? 'M' : 'F', city: '서울' };
    const ch = M.compute(inp); return V.build(M, ch, global.ReportV2.SajuData.build(ch, { now: Date.UTC(2026, 11, 16) })); };
  const txt = h => h.replace(/<[^>]+>/g, '');
  for (let i = 0; i < 120; i++) {
    const a = of(i), b = of(i * 13 + 5), h = V.pairHtml(a, b, { names: ['갑순', '<을돌>'] });
    assert(!/undefined|NaN|\[object/.test(h), '비교 빈 값 ' + i);
    assert(!h.includes('<을돌>') && h.includes('&lt;을돌&gt;'), '이름 이스케이프');
    [a, b].forEach(v => {
      const one = V.consultHtml(v), t = txt(h);
      (one.match(/<span class="mv-k">[^<]*<\/span><span>[^<]*/g) || []).forEach(r => { const val = r.split('<span>')[1]; assert(t.includes(val), '한 사람 카드 문장이 비교에 없음 ' + i + ' ' + val); });
      v.marry.why.concat(v.child.why).forEach(x => assert(h.includes(x.blunt.replace(/&/g, '&amp;')), '근거 빠짐 ' + i));
    });
    const ys = V.pairYears(a, b);
    ys.forEach(q => { assert(h.includes('data-y="' + q.y + '"'), '해 빠짐 ' + i);
      const row = h.split('data-y="' + q.y + '"')[1].split('data-y="')[0], both = (k) => q.s[0][k] && q.s[1][k];
      assert.strictEqual(/둘 다 흔들림/.test(row.split('</div>')[0]), both('shake'), '둘 다 흔들림 표시 ' + i + ' ' + q.y);
      assert.strictEqual(/둘 다 적기/.test(row.split('</div>')[0]), both('wed'), '둘 다 적기 표시 ' + i + ' ' + q.y); });
    { const rows = V.pairRows(a, b); assert(rows.filter(r => r.id === 'inlaw').length <= 1 && !rows.some(r => r.k === '결혼 적기' || r.k === '대운 흐름'), '줄 짝짓기 ' + i); }
  }
  assert.strictEqual(V.pairHtml(null, of(1)), '');
}
console.log('marriage-verdict-sim OK —', n, '명', JSON.stringify(cnt));
