// 두 사람 관계 솔직 판정·시기별 흐름(compat-verdict.js) 시험 — 2026-12-16
//  · 엔진·궁합 점수를 바꾸지 않는다(같은 입력이면 PairCompat 점수 그대로)
//  · 고객용 쉬운 말: % 없음, 명리 용어(충·형·원진·대운·세운·일지·배우자성) 없음, '나가' 같은 조사 틀림 없음, 단정 금지어 없음
//  · 만세력용: 판정·끌림·충돌·세운 길·세운 위기 줄, 연인일 때 결혼 적기
//  · 길한 해와 위기 해가 겹치지 않음, 연도는 올해부터 12년 안
//  · 판정 유형이 한쪽으로 쏠리지 않음
'use strict';
const path = require('path');
const root = path.join(__dirname, '..');
require(path.join(root, 'engine.js'));
require(path.join(root, 'compat-pair.js'));
require(path.join(root, 'compat-verdict.js'));
const M = globalThis.Manse, P = globalThis.PairCompat, V = globalThis.MantraCompatVerdict;
const assert = (c, m) => { if (!c) { console.error('FAIL', m); process.exit(1); } };
let seed = 7; const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
const mk = g => M.compute({ year: 1960 + rnd(45), month: 1 + rnd(12), day: 1 + rnd(28), hour: rnd(24), minute: 0, calendar: 'solar', gender: g, lon: 126.98 });
const NOW = Date.UTC(2026, 11, 16), Y0 = M.yearPillarAt(NOW).sajuYear;
const BAN = [/%/, /충|원진|대운|세운|일지|배우자성|천간합|육합/, /나가 |나의 생활/, /반드시|무조건|절대|확실히/];
const types = {}; let mindN = 0;
for (let i = 0; i < 300; i++) {
  const rel = ['lover', 'lover', 'work', 'friend', 'family'][i % 5];
  const a = mk(i % 2 ? 'M' : 'F'), b = mk(i % 2 ? 'F' : 'M');
  const s1 = P.evaluate(M, a, b, rel, { a: '나', b: '상대' }).score;
  const v = V.build(M, a, b, { names: { a: '나', b: i % 3 ? '지은' : '민수' }, rel, score: s1, now: NOW });
  assert(v, 'build null');
  assert(P.evaluate(M, a, b, rel, { a: '나', b: '상대' }).score === s1, 'pair score changed');
  types[v.type] = (types[v.type] || 0) + 1;
  const gy = new Set(v.good.map(q => q.y)); v.bad.forEach(q => assert(!gy.has(q.y), 'good/bad overlap ' + q.y));
  v.years.forEach(q => assert(q.y >= Y0 && q.y <= Y0 + 11, 'year range'));
  const plainRaw = V.plainHtml(v, { rel });
  // 2026-12-16 마음 다루기: 올해·내년 카드 중 잔잔하지 않은 해마다 하나, 관계 종류 문안, 칩·두 목록
  { const nm = (plainRaw.match(/class="cvm /g) || []).length, cards = [...plainRaw.matchAll(/<div class="cvp-card c-(\w)">/g)].slice(0, 2).filter(m => m[1] !== 'n').length;
    assert(nm === cards, 'mind count ' + nm + ' vs ' + cards); mindN += nm;
    if (nm) { const set = V.MIND[rel]; const eq = t => t.replace(/"/g, "&quot;"); assert(plainRaw.includes(eq(set.bad.k)) || plainRaw.includes(eq(set.good.k)) || plainRaw.includes(V.MIND_MID[rel]), 'mind rel text ' + rel);
      assert(/<p class="cvm-emo"><small>올라오기 쉬운 마음<\/small><span>/.test(plainRaw) && /<b>마음 다루기<\/b><ul><li>/.test(plainRaw) && /<b>이렇게 해 보세요<\/b><ul><li>/.test(plainRaw), 'mind shape'); } }
  // 명리 용어는 접힌 '근거 보기' 안에만(본문에서는 금지)
  const plain = plainRaw.replace(/<details class="cvp-basis">[\s\S]*?<\/details>/g, ' ').replace(/<[^>]+>/g, ' ');
  // 시기별 카드(2판): 올해·내년 카드 + 그 뒤 3년 묶음, 카드마다 장면·조심·해 볼 것·근거
  const cards = (plainRaw.match(/class="cvp-card /g) || []).length;
  assert(cards >= 4, 'period cards ' + cards);
  assert(plainRaw.includes('>' + Y0 + '년</b><span class="cvp-tag">올해') && plainRaw.includes('>' + (Y0 + 1) + '년</b><span class="cvp-tag">내년'), 'this/next year cards');
  // 카드마다: 한 줄 요약(조심·해 볼 것) + '자세히 보기' 접기(그 안에 근거 보기)
  assert((plainRaw.match(/<dt class="ca">조심<\/dt>/g) || []).length === cards && (plainRaw.match(/<dt class="tr">해 볼 것<\/dt>/g) || []).length === cards, 'summary rows per card');
  assert((plainRaw.match(/<dt class="sc">장면<\/dt>/g) || []).length === 2 && (plainRaw.match(/class="cvp-yrs"/g) || []).length === cards - 2, 'year/bundle layout');
  assert((plainRaw.match(/자세히 보기/g) || []).length === cards && (plainRaw.match(/근거 보기/g) || []).length === cards, 'more/basis per card');
  // 12년 한눈 띠: 올해부터 한 칸씩
  const rib = [...plainRaw.matchAll(/<span role="listitem" class="c-[gbmn][^"]*" title="(\d{4})년/g)].map(m => +m[1]);
  assert(rib.length === 12 && rib[0] === Y0 && rib[11] === Y0 + 11, 'ribbon years ' + rib.join(','));
  // 보이는 글(접기 밖)은 짧게: 시기 부분 1,000자 + 칸 수 비례 안쪽
  const vis = plainRaw.slice(plainRaw.indexOf('시기별로')).replace(/<details[\s\S]*?<\/details>/g, '').replace(/<[^>]+>/g, '').length;
  assert(vis < 2400, 'visible text too long ' + vis);
  [...plainRaw.slice(plainRaw.indexOf('class="cvp"')).matchAll(/<p>([^<]*)<\/p>/g)].forEach(m => assert(!/요 [가-힣]/.test(m[1]), 'sentence without period :: ' + m[1].slice(0, 80)));
  assert(!/\{[NM]/.test(plainRaw) && !/undefined|null|NaN/.test(plain), 'template leftovers');
  // 12년이 카드에 빠짐없이 한 번씩
  const yrs = [...plainRaw.matchAll(/<b>(\d{4})(?:~(\d{4}))?년<\/b>/g)].filter(m => +m[1] >= Y0);
  const covered = new Set(); [...plainRaw.matchAll(/<li class="c-[gbmn]"><b>(\d{4})<\/b>/g)].forEach(m => covered.add(+m[1])); covered.add(Y0); covered.add(Y0 + 1);
  for (let y = Y0; y <= Y0 + 11; y++) assert(covered.has(y), 'year missing in cards ' + y);
  BAN.forEach(re => assert(!re.test(plain), 'plain banned ' + re + ' :: ' + (plain.match(re) || [])[0] + ' in ' + plain.slice(0, 400)));
  assert(/솔직하게, 두 사람 관계는/.test(plain) && /옛 명리 방식/.test(plain), 'plain heads');
  if (rel !== 'lover') assert(!/배우자감|결혼까지/.test(plain), 'non-lover mentions spouse');
  const con = V.consultHtml(v, { rel }).replace(/<[^>]+>/g, ' ');
  ['판정', '끌림', '충돌', '세운 길', '세운 위기'].forEach(k => assert(con.includes(k), 'consult row ' + k));
  if (rel === 'lover') assert(con.includes('결혼 적기'), 'consult marriage row');
  assert(con.includes('시기별 상세') && /근거/.test(con), 'consult period cards');
}
const n = Object.values(types).reduce((x, y) => x + y, 0);
Object.keys(types).forEach(k => assert(types[k] / n < 0.6, 'type skew ' + k));
assert(Object.keys(types).length >= 4, 'too few types ' + JSON.stringify(types));
// 마음 다루기 문안: 금지어·%·한 줄 두 문장 없음
Object.keys(V.MIND).forEach(r => ['bad', 'good'].forEach(t => { const m = V.MIND[r][t]; [m.k, ...m.mind, ...m.act].forEach(x => { assert(!/%|바람|외도|불륜|충|대운|세운|반드시|무조건/.test(x), 'mind ban ' + x); assert(!/\.\s/.test(x), 'two sentences ' + x); }); assert(m.emo.length >= 2 && m.mind.length >= 2 && m.act.length >= 2, 'mind size ' + r + t); }));
assert(mindN > 200, 'mind too rare ' + mindN);
console.log('compat-verdict-sim OK — 300 쌍', JSON.stringify(types), '마음 카드', mindN);
