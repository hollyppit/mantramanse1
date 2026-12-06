// 2026-12-07 사용자 '주제별 상세풀이 패널 이미지 안 올라오는 장 전수검토·개선': 내 오행 그림이 모자라 빈 장은 이웃 오행 같은 주제 그림 한 장(반복 없이, FIT 1·2순위)
//   검증: node tests/panel-borrow-sim.cjs
const path=require('path'),fs=require('fs'),vm=require('vm'),assert=require('assert/strict');const root=path.join(__dirname,'..');global.window=globalThis;
for (const f of ['engine.js','report/v2/saju-data.js','report/v2/reading-catalog.js','report/v2/reading-media.js']) vm.runInThisContext(fs.readFileSync(path.join(root,f),'utf8'),{filename:f});
const R=globalThis.ReportV2,M=globalThis.Manse,RM=R.ReadingMedia;
const EL=['wood','fire','earth','metal','water'],KINDS=['action','career','career_conflict','career_daily','career_practice','children','daewoon','family','identity','love','love_conflict','love_daily','love_practice','marriage','monthly','relationship','remedy','self_conflict','self_daily','self_practice','sewoon','shadow','talent','wealth','wealth_conflict','wealth_daily','wealth_practice'];
const pool=[];for(const el of EL)for(const g of['M','F'])for(const k of KINDS){const ph=(k.split('_')[1]||'');pool.push({id:`panel-${el}-${k}-${g}`,type:'image',url:`/c/${el}-${k}-${g}.webp`,posterUrl:`/c/${el}-${k}-${g}.webp`,enabled:true,tagsApproved:true,elementTags:[el],themeTags:[k.split('_')[0]],...(ph?{phase:ph,paragraphRole:ph}:{})});}
const chapters=(globalThis.MantraEditorial.defaults().chapters||[]).filter(c=>c.state!=='archived'&&/^timeline_/.test(c.id)).sort((a,b)=>(a.order||0)-(b.order||0)).map(c=>({id:c.id,editorialContractId:c.id,editorialTopicId:c.topicId,title:c.title}));
let tot=0,empty=0,borrowed=0;
for(const [y,mo,d,h,g] of [[1988,6,15,10,'F'],[1992,5,13,0,'M'],[1985,11,2,14,'F'],[1970,3,9,7,'M'],[2001,8,30,22,'F'],[1960,1,15,3,'F']]){const ch=M.compute({year:y,month:mo,day:d,hour:h,minute:0,calendar:'solar',leap:false,gender:g,city:'서울'}),sd=R.SajuData.build(ch,{now:Date.UTC(2026,11,7)});
 for(const t of['self','wealth','career','love']){const bk=chapters.filter(c=>c.id.startsWith('timeline_'+t+'_'));const r=RM.planReport(pool,bk,sd,3);const seen=new Set();bk.forEach(c=>{tot++;const list=r[c.id]||[],n=list.length;if(!n){empty++;assert.ok(/^timeline_(self_(02|03|36|peak)|wealth_01)$/.test(c.id),'그림 없는 장 '+c.id);}const b=list.filter(m=>m.borrowed);borrowed+=b.length;if(b.length){assert.equal(n,1,'빌린 그림은 빈 장에 한 장만 '+c.id);assert.ok(b[0].fit<=1,'빌린 그림은 잘 맞을 때만 '+c.id);assert.notEqual(b[0].borrowed,(({목:'wood',화:'fire',토:'earth',금:'metal',수:'water'})[sd.dayMaster.el]||sd.dayMaster.el));}list.forEach(m=>{const k=RM.identity(m);assert.ok(!seen.has(k),'책 안 반복 '+k);seen.add(k);});});}}
assert.ok(borrowed>0&&empty<=30,'빈 장 '+empty);console.log('PASS panel-borrow-sim: 책 단위 '+tot+'장 중 그림 없는 장 '+empty+'(설계상 비운 장만), 이웃 오행 빌린 그림 '+borrowed+'장, 반복 0');
// 그림 없이 먼저 그린 장(fixed 빈 배열)은 다시 배정된다 — 그림 있는 고정 장은 그대로
{ const ch = M.compute({ year: 1988, month: 6, day: 15, hour: 10, minute: 0, calendar: 'solar', leap: false, gender: 'F', city: '서울' }), sd = R.SajuData.build(ch, { now: Date.UTC(2026, 11, 7) });
  const bk = chapters.filter(c => c.id.startsWith('timeline_wealth_')), first = RM.planReport(pool, bk, sd, 3), fixed = {};
  bk.forEach(c => { fixed[c.id] = c.id === 'timeline_wealth_03' ? [] : first[c.id]; });
  const again = RM.planReport(pool, bk, sd, 3, null, fixed);
  assert.ok(again.timeline_wealth_03.length, '빈 고정 장 다시 배정'); assert.deepEqual(again.timeline_wealth_02.map(RM.identity), first.timeline_wealth_02.map(RM.identity), '그림 있는 고정 장 유지'); }
// 배정이 다시 짜여 그림이 다른 장으로 옮겨 가면 새 장이 '한 번만' 기록을 넘겨받는다(먼저 그린 장 기록 때문에 그림이 빠지지 않게)
{ vm.runInThisContext(fs.readFileSync(path.join(root, 'report/v2/fact-once.js'), 'utf8')); const FO = R.FactOnce, s0 = { dayMaster: { stem: '경' }, strength: { band: 'mid' }, nowYear: 2026 };
  FO.reset(); assert.equal(FO.own(s0, 'img:/p.webp', 'A'), true); assert.equal(FO.take(s0, 'img:/p.webp', 'B'), true); assert.equal(FO.own(s0, 'img:/p.webp', 'A'), false, '옮긴 뒤 옛 장은 안 보임'); FO.reset();
  assert.match(fs.readFileSync(path.join(root, 'report/v2/reading-text.js'), 'utf8'), /\(media\.planned&&R\.FactOnce\.take\|\|R\.FactOnce\.own\)\(c\.readingFeature\.sd,'img:'\+media\.poster/);
  // 배정표 그림만 planned 표시(배정표 밖 장 그림은 먼저 그린 장 우선 — 같은 그림이 여러 장에 깔리지 않게)
  const ch2 = M.compute({ year: 1988, month: 6, day: 15, hour: 10, minute: 0, calendar: 'solar', leap: false, gender: 'F', city: '서울' }), sd2 = R.SajuData.build(ch2, { now: Date.UTC(2026, 11, 7) });
  const pl = RM.planReport(pool, chapters.filter(c => c.id.startsWith('timeline_love_')), sd2, 3); assert.ok(Object.values(pl).flat().length && Object.values(pl).flat().every(m => m.planned === true));
  assert.ok(!RM.pick(pool, chapters[0], sd2, 3).some(m => m.planned), '배정표 밖 고르기는 planned 아님'); }
// 배정표에 아직 없는 장(늦게 붙는 기운 흐름 장)은 배정표가 다른 장에 준 그림을 빼고 고른다
assert.match(fs.readFileSync(path.join(root, 'report/v2/viewer.js'), 'utf8'), /R\.SealReader\.media\(panelPool\(\),c,S\.sd,planUsed\|\|undefined\)/);
// 처음 그리는 문서(buildDoc)도 배정표를 따른다 — 다시 그리지 않는 장이 다른 장 그림을 들고 있지 않게
{ const vw = fs.readFileSync(path.join(root, 'report/v2/viewer.js'), 'utf8'); assert.match(vw, /function docMedia\(c\)\{/); assert.match(vw, /c\.readingMedia=docMedia\(c\);h\+='<article class="chap"/); assert.ok(!/c\.readingMedia=R\.ReadingMedia\?R\.ReadingMedia\.pick\(panelPool\(\),c,S\.sd,3\):\[\];h\+=/.test(vw)); }
