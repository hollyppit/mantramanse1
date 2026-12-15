// 상세풀이 솔직 판정 1단계(report/v2/life-reading.js) 검사: node tests/life-reading-sim.cjs
// 배우자·자식·10년 운 지도 장에 쉬운 말 블록이 들어가는지, 금지어(바람·외도·어두운 내면)·%·명리 용어가 본문에 없는지, 끄는 스위치가 듣는지
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
vm.runInThisContext(fs.readFileSync(path.join(root, 'engine.js'), 'utf8'), { filename: 'engine.js' });
globalThis.window = globalThis;
['saju-data', 'deep', 'deep-life', 'deep-time'].forEach(f => vm.runInThisContext(fs.readFileSync(path.join(root, 'report/v2', f + '.js'), 'utf8'), { filename: f + '.js' }));
['marriage-verdict.js', 'life-verdict.js', 'report/v2/life-reading.js'].forEach(f => vm.runInThisContext(fs.readFileSync(path.join(root, f), 'utf8'), { filename: f }));
const M = globalThis.Manse, R = globalThis.ReportV2, D = R.Deep, L = R.LifeReading;
const fail = m => { console.error('FAIL ' + m); process.exit(1); };
if (!L) fail('LifeReading 없음');
const idx = fs.readFileSync(path.join(root, 'report/v2/index.html'), 'utf8');
if (!/life-verdict\.js\?v=[^"]+"><\/script><script src="life-reading\.js/.test(idx)) fail('상세풀이 index.html 연결(life-verdict 다음 life-reading)');
if (/shadow-verdict/.test(idx)) fail('어두운 내면이 상세풀이에 들어감');
const flags = fs.readFileSync(path.join(root, 'functions/api/luck-flags.js'), 'utf8'); if (!/'lifeRead1Off'/.test(flags)) fail('서버 스위치 이름 lifeRead1Off 없음');
const strip = h => h.replace(/<details[\s\S]*?<\/details>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const BAN = /바람|외도|불륜|범죄|도박|사기꾼|\d+\s*%|편관|정관|편재|정재|상관|식신|비견|겁재|편인|정인|일지|시주|대운|세운|12운성|용신|오형인|음양이십오인/;
let seed = 21; const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
const now = Date.UTC(2026, 11, 16);
let n = 0;
for (let i = 0; i < 60; i++) {
  const ch = M.compute({ year: 1960 + rnd(45), month: 1 + rnd(12), day: 1 + rnd(28), hour: rnd(24), minute: 0, calendar: 'solar', gender: i % 2 ? 'M' : 'F', city: '서울' });
  const sd = R.SajuData.build(ch, { now }), H = { M, ch, sd, now, name: '', assets: {} };
  [['deep_spouse', /솔직하게, 어떤 (아내를|남편을) 만나/], ['deep_children', /솔직하게, 아들·딸은 어떤 아이일까/], ['deep_daewoon', /인생 전체로 보면, 언제 풀릴까/]].forEach(([id, re]) => {
    let o; try { o = D.SECTIONS[id](H); } catch (e) { fail(id + ' 오류 ' + e.message); }
    const sc = o.scenes.find(s => re.test(s.html)); if (!sc) fail(id + ' 블록 없음 #' + i);
    const body = strip(sc.html); if (BAN.test(body)) fail(id + ' 본문 금지어 "' + body.match(BAN)[0] + '" #' + i + ' : ' + body.slice(0, 200));
    if (/undefined|NaN|\[object/.test(sc.html)) fail(id + ' undefined #' + i);
    if (!/명리 근거 보기/.test(sc.html)) fail(id + ' 근거 접기 없음');
    if (o.scenes.filter(s => re.test(s.html)).length !== 1) fail(id + ' 두 번 들어감');
    n++;
  });
}
// 끄는 스위치
globalThis.MANTRA_FLAGS = { lifeRead1Off: true };
{ const ch = M.compute({ year: 1990, month: 3, day: 15, hour: 14, minute: 0, calendar: 'solar', gender: 'F', city: '서울' }), sd = R.SajuData.build(ch, { now });
  if (D.SECTIONS.deep_spouse({ M, ch, sd, now, name: '', assets: {} }).scenes.some(s => /솔직하게, 어떤 (아내|남편)/.test(s.html))) fail('끄는 스위치가 안 들음'); }
console.log('life-reading-sim OK — ' + n + '개 장 블록, 금지어·% 없음, 끄는 스위치 동작');
