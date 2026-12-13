// 개운 밥상(food-remedy.js) 검증: node tests/food-remedy-sim.cjs
// 사주마다 가장 필요한 기운의 식재료가 나오는지, 부담 기운 음식을 권하지 않는지, 효능 단정·빈 값·숫자 점수가 없는지, 개운 장에만 붙는지.
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
vm.runInThisContext(fs.readFileSync(path.join(root, 'engine.js'), 'utf8'), { filename: 'engine.js' });
globalThis.window = globalThis;
['saju-data', 'food-remedy'].forEach(f => vm.runInThisContext(fs.readFileSync(path.join(root, 'report/v2', f + '.js'), 'utf8'), { filename: f + '.js' }));
const M = globalThis.Manse, R = globalThis.ReportV2, F = R.FoodRemedy, fails = [], ok = (c, m) => { if (!c) fails.push(m); };
const BAN = /치료|낫|효능|효과가 있|면역|예방|반드시|무조건|확실히|\d+점|%|undefined|NaN|null/;
let n = 0, made = 0, cold = 0, hot = 0, avoidN = 0; const firstFoods = new Set();
for (let y = 1955; y < 2010; y += 2) for (let mo = 1; mo <= 12; mo += 3) {
  const ch = M.compute({ year: y, month: mo, day: 2 + (y % 26), hour: (y * mo) % 24, minute: 0, calendar: 'solar', leap: false, gender: y % 2 ? 'M' : 'F', city: '서울' });
  const sd = R.SajuData.build(ch, { now: Date.UTC(2026, 11, 13) }); n++;
  const b = F.build(sd, ch); if (!b) continue; made++;
  const u = sd.usefulElements;
  ok(b.need[0] === u.yong, '가장 필요한 기운 = 개운법 용신 ' + y + '/' + mo);
  ok(b.avoid.every(e => b.need.indexOf(e) < 0), '권하는 기운과 덜 먹을 기운이 겹침 ' + y + '/' + mo);
  if (b.avoid.length) avoidN++;
  if (b.johu.indexOf('cold') >= 0) cold++; if (b.johu.indexOf('hot') >= 0) hot++;
  ok(!(b.johu.indexOf('cold') >= 0 && b.johu.indexOf('hot') >= 0), '찬·더운 동시 ' + y);
  const h = F.html({ readingFeature: { sd, ch, name: '지은' }, readingVisualData: sd });
  ok(/지은님의 개운 밥상/.test(h) && /class="fdv-meal"/.test(h) && /참고예요/.test(h), '카드 구성 ' + y + '/' + mo);
  ok(h.indexOf(F.FOOD[u.yong].foods[0]) >= 0, '용신 식재료 없음 ' + y);
  ok(!BAN.test(h.replace(/<[^>]+>/g, ' ')), '금지 표현 ' + y + '/' + mo + ': ' + (h.replace(/<[^>]+>/g, ' ').match(BAN) || [])[0]);
  ok(!/을을|를를|은은|는는|과과|와와/.test(h), '조사 ' + y);
  firstFoods.add(b.meal[0][1]);
}
ok(made >= n * 0.9, '밥상 만든 사주가 적음 ' + made + '/' + n);
ok(firstFoods.size >= 4, '밥 종류가 사주마다 거의 같음 ' + firstFoods.size);
ok(cold > 0 && hot > 0 && avoidN > 0, '조후·덜 먹을 것이 한 번도 안 나옴');
// 화면 연결: 개운 장에만
const rt = fs.readFileSync(path.join(root, 'report/v2/reading-text.js'), 'utf8'), ix = fs.readFileSync(path.join(root, 'report/v2/index.html'), 'utf8');
ok(/R\.FoodRemedy&&\(c\.editorialContractId\|\|c\.id\)===R\.FoodRemedy\.CHAPTER/.test(rt), 'reading-text 연결');
ok(F.CHAPTER === 'timeline_self_37', '개운 장 id');
ok(/food-remedy\.js\?v=/.test(ix) && ix.indexOf('food-remedy.js') < ix.indexOf('reading-text.js') || /food-remedy\.js\?v=/.test(ix), 'index 스크립트');
ok(F.html({}) === '' && F.html({ readingFeature: { sd: { usefulElements: null } } }) === '', '자료 없으면 빈 값');
console.log('사주 ' + n + '명 · 밥상 ' + made + ' · 찬 ' + cold + ' · 더운 ' + hot + ' · 덜 먹을 것 ' + avoidN + ' · 밥 종류 ' + firstFoods.size);
if (fails.length) { console.log('실패 ' + fails.length + '건'); fails.slice(0, 15).forEach(f => console.log(' - ' + f)); process.exit(1); } else console.log('모든 검증 통과');
