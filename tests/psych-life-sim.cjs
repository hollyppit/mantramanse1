// 심리 솔루션 × 삶의 사건(psych-life.js) 검사 — 2026-12-16: 300명, 해는 앞으로 12년 안·간지 있음, ④ 블록 있음, undefined/NaN 없음, 엔진 결과 불변
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert');const root=path.join(__dirname,'..');global.window=global;
for(const f of ['engine.js','luck-grade.js','report/v2/saju-data.js','marriage-verdict.js','life-verdict.js','shadow-verdict.js','psych-data.js','psych.js','psych-body.js','psych-life.js','psych-view.js'])vm.runInThisContext(fs.readFileSync(path.join(root,f),'utf8'),{filename:f});
const M=global.Manse,NOW=Date.UTC(2026,11,16),esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let n=0,withY=0,heavy=0,doms={};
for(let i=0;i<300;i++){const ch=M.compute({year:1958+(i*7)%47,month:1+(i*5)%12,day:1+(i*11)%28,hour:(i*3)%24,minute:0,calendar:'solar',gender:i%2?'M':'F',city:'서울'});if(!ch)continue;n++;
const before=JSON.stringify(ch.pillars)+JSON.stringify(ch.relations);
const sd=global.ReportV2.SajuData.build(ch,{now:NOW});const v=global.MantraPsychLife.build(M,ch,sd,{now:NOW});
// 2026-12-16 고객 화면(plain)엔 이혼·재혼 시기(split)·이성 문제 해(affair)가 없어야 한다
const vp=global.MantraPsychLife.build(M,ch,sd,{now:NOW,plain:true});if(vp.years.some(r=>r.items.some(it=>it.dom==='split'||it.dom==='affair')))throw new Error('고객 화면에 이혼·이성 시기 '+i);
v.years.forEach(r=>{assert(r.y>=v.from&&r.y<=v.to);assert(r.gz,'gz '+r.y);assert(r.items.length)});
if(v.years.length)withY++;if(v.heavy.length)heavy++;v.doms.forEach(d=>doms[d.dom]=(doms[d.dom]||0)+1);
const h=global.MantraPsychView.html(M,ch,{esc,now:NOW,term:(k,l)=>l});assert(h.includes('④ 삶의 사건과 스트레스'),'no block '+i);assert(!/undefined|NaN/.test(h.replace(/<[^>]+>/g,' ')),'undef '+i);
assert.strictEqual(JSON.stringify(ch.pillars)+JSON.stringify(ch.relations),before);}
console.log('psych-life OK',n,'명, 사건 해 있음',withY,'겹치는 해 있음',heavy,JSON.stringify(doms));
