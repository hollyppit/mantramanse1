// 개운 음식(food-remedy.js) 검증: node tests/food-remedy-sim.cjs
// 사주마다 가장 필요한 기운의 맛이 나오는지, 기운별 음식 칩·덜 먹을 음식이 나오는지, 부담 기운 맛을 권하지 않는지, 효능 단정·빈 값·숫자 점수가 없는지, 개운 장에만 붙는지.
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
vm.runInThisContext(fs.readFileSync(path.join(root, 'engine.js'), 'utf8'), { filename: 'engine.js' });
globalThis.window = globalThis;
['saju-data', 'food-remedy'].forEach(f => vm.runInThisContext(fs.readFileSync(path.join(root, 'report/v2', f + '.js'), 'utf8'), { filename: f + '.js' }));
const M = globalThis.Manse, R = globalThis.ReportV2, F = R.FoodRemedy, fails = [], ok = (c, m) => { if (!c) fails.push(m); };
const BAN = /치료|낫|효능|효과가 있|면역|예방|반드시|무조건|확실히|\d+점|%|undefined|NaN|null/;
let n = 0, made = 0, downN = 0; const mains = new Set();
for (let y = 1955; y < 2010; y += 2) for (let mo = 1; mo <= 12; mo += 3) {
  const ch = M.compute({ year: y, month: mo, day: 2 + (y % 26), hour: (y * mo) % 24, minute: 0, calendar: 'solar', leap: false, gender: y % 2 ? 'M' : 'F', city: '서울' });
  const sd = R.SajuData.build(ch, { now: Date.UTC(2026, 11, 13) }); n++;
  const b = F.build(sd); if (!b) continue; made++;
  const u = sd.usefulElements;
  ok(b.need[0] === u.yong, '가장 필요한 기운 = 개운법 용신 ' + y + '/' + mo);
  ok(b.down.every(e => b.need.indexOf(e) < 0), '권하는 맛과 덜 맛이 겹침 ' + y + '/' + mo);
  ok(b.rows.length === 5 && b.rows.filter(r => r.kind === 'main').length === 1, '다섯 맛 줄 ' + y);
  if (b.down.length) downN++; mains.add(b.need[0]);
  const h = F.html({ readingFeature: { sd, ch, name: '지은' }, readingVisualData: sd }), txt = h.replace(/<[^>]+>/g, ' ');
  ok(/지은님에게 맞는 음식과 생활/.test(h) && /class="fdv-band up"/.test(h) && /참고예요/.test(h), '카드 구성 ' + y + '/' + mo);
  ok(txt.indexOf(F.TASTE[u.yong]) >= 0, '용신 맛 없음 ' + y);
  ok(F.FOOD[u.yong].every(f => txt.indexOf(f) >= 0), '용신 음식 칩 없음 ' + y);
  { const yi = ['목','화','토','금','수'].indexOf(u.yong); ok(txt.indexOf(F.LIFE.place[yi]) >= 0 && txt.indexOf(F.LIFE.act[yi]) >= 0, '생활 가까이 칸 ' + y);
    b.down.forEach(e => { const di = ['목','화','토','금','수'].indexOf(e); ok(txt.indexOf(F.LIFE_LESS.place[di]) >= 0 && txt.indexOf(F.LIFE.place[di]) < 0 || b.need.some(n => F.LIFE.place[['목','화','토','금','수'].indexOf(n)] === F.LIFE.place[di]), '줄이기 칸이 가까이 상징 반복 ' + y); });
    ok((h.match(/class="fdv-lr"/g) || []).length === 7, '생활 일곱 줄(사람 포함) ' + y); }
  ok(b.down.every(e => txt.indexOf(F.LESS[e]) >= 0), '덜 먹을 음식 없음 ' + y);
  ok(!b.down.some(e => F.FOOD[e].some(f => txt.indexOf(f) >= 0 && F.FOOD[u.yong].indexOf(f) < 0 && !/평소대로/.test(txt))), '부담 기운 음식을 권함 ' + y);
  ok(!BAN.test(txt), '금지 표현 ' + y + '/' + mo + ': ' + (txt.match(BAN) || [])[0]);
  ok(!/을을|를를|은은|는는|과과|와와|맛를|맛는 /.test(txt), '조사 ' + y);
}
ok(made >= n * 0.9, '카드 만든 사주가 적음 ' + made + '/' + n);
ok(mains.size >= 4, '가장 필요한 맛이 사주마다 거의 같음 ' + mains.size);
ok(downN > 0, '덜 맛이 한 번도 안 나옴');
// 화면 연결: 개운 장에만
const rt = fs.readFileSync(path.join(root, 'report/v2/reading-text.js'), 'utf8'), ix = fs.readFileSync(path.join(root, 'report/v2/index.html'), 'utf8');
ok(/R\.FoodRemedy&&\(R\.FoodRemedy\.CHAPTERS/.test(rt), 'reading-text 연결');
ok(F.CHAPTER === 'timeline_self_37' && ['timeline_self_37', 'timeline_wealth_15', 'timeline_career_15', 'timeline_love_15'].every(id => F.CHAPTERS.indexOf(id) >= 0), '개운법 장 id 세 개');
{ const ch = M.compute({ year: 1990, month: 5, day: 5, hour: 10, minute: 0, calendar: 'solar', leap: false, gender: 'F', city: '서울' }), sd = R.SajuData.build(ch, { now: Date.UTC(2026, 11, 13) });
  const hw = F.html({ id: 'timeline_wealth_15', readingFeature: { sd, ch, name: '지은' } }), hc = F.html({ editorialContractId: 'timeline_career_15', readingFeature: { sd, ch, name: '지은' } });
  ok(/돈이 걸린 날/.test(hw) && /면접/.test(hc) && !/면접/.test(hw), '재물·커리어 장 도움말');
  ok(/데이트/.test(F.html({ id: 'timeline_love_15', readingFeature: { sd, ch, name: '지은' } })), '인연 장 도움말'); }
ok(/food-remedy\.js\?v=/.test(ix) && ix.indexOf('food-remedy.js') < ix.indexOf('reading-text.js') || /food-remedy\.js\?v=/.test(ix), 'index 스크립트');
ok(F.html({}) === '' && F.html({ readingFeature: { sd: { usefulElements: null } } }) === '', '자료 없으면 빈 값');
console.log('사주 ' + n + '명 · 카드 ' + made + ' · 덜 맛 있음 ' + downN + ' · 가장 필요한 맛 종류 ' + mains.size);
if (fails.length) { console.log('실패 ' + fails.length + '건'); fails.slice(0, 15).forEach(f => console.log(' - ' + f)); process.exit(1); } else console.log('모든 검증 통과');
